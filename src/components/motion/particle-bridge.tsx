"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { useMotionPreference } from "@/hooks/use-motion-preference";
import { useIsDark } from "@/hooks/use-is-dark";
import { useT } from "@/i18n/locale";
import { useSoftProgress } from "@/hooks/use-soft-progress";
import { donePreparing, startPreparing, whenStill } from "@/lib/stage-work";
import { EASE } from "@/lib/motion";
import type { Story, StoryKind } from "@/components/three/particle-story";
import { onDropFalling } from "@/components/motion/liquid-reveal";

/*
 * A particle story between two home page sections (particle-story.ts), played by the scroll: the
 * section is pinned for a stretch of scrolling, and the forms and captions follow it, forwards and back.
 *   genesis   atoms → water molecules → DNA → a drop. The drop then falls on into the next section,
 *             which opens where it lands (liquid-reveal.tsx draws the fall; this hides its own drop).
 *   infusion  a bud unfolds into a flower, holds, then its petals fall out of the bottom as the page
 *             moves on into the next section.
 * With `interactive` the visitor can stir the particles with the pointer, and click or tap to send a
 * ripple through them.
 * Reduced motion: one still screen, the last caption with the final form.
 */

export type Caption = { kicker: string; title: string; line?: string };

/** The last form: the drop's (Genesis) or the falling stream (Infusion). */
const LAST = 4;
/** How much scrolling plays each story (the preload margin in aurora-3d.tsx counts on the first). */
const SCRUB_SVH: Record<StoryKind, number> = { genesis: 360, infusion: 240 };
const smooth = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};

/** Infusion, for a point of the scroll (1 = the pin lets go, and on as the page leaves): how far the flower is open … */
const bloomAt = (v: number) => smooth(v / 0.55);
/** … and the form: the flower, then its petals falling, still falling as the page moves on. */
const petalsAt = (v: number) => LAST - 1 + smooth((v - 0.8) / 0.52);

/** Genesis is split into this many steps: one per form, and a last short one for the closing caption. */
const SCRUB_STEPS = 4.5;
/** The form at a point (0–1) of the scroll: each one holds for a moment, then turns into the next. */
function formAt(v: number) {
  const s = v * SCRUB_STEPS;
  const i = Math.floor(s);
  if (i >= LAST - 1) return LAST - 1; // the drop
  return i + smooth((s - i - 0.35) / 0.65);
}
/** The caption that goes with it. */
const captionAt = (v: number) => (v * SCRUB_STEPS >= 3.7 ? LAST : Math.round(formAt(v)));
export function ParticleBridge({
  id,
  kind,
  captions,
  glow,
  interactive = false,
}: {
  id: string;
  kind: StoryKind;
  /** Genesis: one per form, and a closing one. Infusion: one. */
  captions: Caption[];
  /** Background glow colour behind the particles. */
  glow: string;
  /** Stir with the pointer, ripple on click / tap. */
  interactive?: boolean;
}) {
  const t = useT();
  const reduce = useMotionPreference();
  const dark = useIsDark();
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const story = useRef<Story | null>(null);
  const [step, setStep] = useState(0);
  const [finePointer, setFinePointer] = useState(true);
  const pin = SCRUB_SVH[kind];
  // over the whole track, including the screen in which the page leaves it
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end start"] });
  const soft = useSoftProgress(scrollYProgress, 10);
  /** Shows the story at a point of the scroll. */
  const show = useCallback(
    (progress: number, jump = false) => {
      const s = story.current;
      const v = (progress * (pin + 100)) / pin; // 1 = the pin lets go
      if (kind === "infusion") {
        s?.grow(bloomAt(v));
        s?.jump(petalsAt(v)); // (already softened)
      } else {
        const form = formAt(Math.min(1, v));
        if (jump) s?.jump(form);
        else s?.setChapter(form);
        setStep(captionAt(Math.min(1, v)));
      }
    },
    [kind, pin]
  );
  useMotionValueEvent(soft, "change", (v) => {
    if (!reduce) show(v);
  });
  // The falling copy of the drop takes over from the story's own (liquid-reveal.tsx).
  useEffect(() => {
    if (kind !== "genesis") return;
    return onDropFalling((falling) => {
      if (!canvas.current) return;
      canvas.current.style.opacity = falling ? "0" : "";
      canvas.current.toggleAttribute("data-covered", falling); // hidden, so not drawn (stage-work.ts)
    });
  }, [kind]);

  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine)");
    const read = () => setFinePointer(mq.matches);
    read();
    mq.addEventListener("change", read);
    return () => mq.removeEventListener("change", read);
  }, []);

  // the particle field, loaded as the section comes near
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let cancelled = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || story.current) return;
        io.disconnect();
        startPreparing(c);
        // built once the page is still: under the curtain, not while it sweeps
        void import("@/components/three/particle-story").then(async ({ mountStory }) => {
          await whenStill();
          if (cancelled) return;
          story.current = mountStory(c, kind, { reduced: reduce, theme: dark ? "dark" : "light", interactive });
          // development only: lets a visual check jump a story to any form
          if (process.env.NODE_ENV === "development") ((window as unknown as { __stories?: Record<string, Story> }).__stories ??= {})[id] = story.current;
          if (reduce) story.current.jump(LAST - 1);
          else show(soft.get(), true);
        }).catch((err) => console.error("Particle story failed to load", err)).finally(() => donePreparing(c));
      },
      { rootMargin: "80% 0px" }
    );
    io.observe(c);
    const host = c.parentElement;
    const move = (e: PointerEvent) => story.current?.setPointer(e.clientX, e.clientY);
    const leave = () => story.current?.setPointer(null, null);
    const down = (e: PointerEvent) => {
      if (!interactive || (e.target as HTMLElement).closest("a, button")) return;
      story.current?.pulse(e.clientX, e.clientY);
      if (e.pointerType !== "mouse") story.current?.setPointer(e.clientX, e.clientY);
    };
    const up = (e: PointerEvent) => e.pointerType !== "mouse" && story.current?.setPointer(null, null);
    host?.addEventListener("pointermove", move);
    host?.addEventListener("pointerleave", leave);
    host?.addEventListener("pointerdown", down);
    host?.addEventListener("pointerup", up);
    return () => {
      cancelled = true;
      donePreparing(c);
      io.disconnect();
      host?.removeEventListener("pointermove", move);
      host?.removeEventListener("pointerleave", leave);
      host?.removeEventListener("pointerdown", down);
      host?.removeEventListener("pointerup", up);
      story.current?.dispose();
      story.current = null;
    };
  }, [id, kind, reduce, dark, interactive, show, soft]);

  // reduced motion: the story is shown at its last caption
  const shown = reduce ? captions.length - 1 : step;
  const cap = captions[shown];
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <section
      ref={section}
      id={id}
      aria-label={t(captions[captions.length - 1].kicker)}
      className="relative"
      // the home page's one surface, the same as the sections above and below, in either theme
      style={{ background: "var(--home-surface)", height: reduce ? undefined : `${100 + pin}svh` }}
    >
      <div
        className={`h-svh min-h-[560px] overflow-hidden ${reduce ? "relative" : "sticky top-0"} ${interactive && !reduce ? "cursor-crosshair" : ""}`}
        style={{ background: "var(--home-surface)" }}
      >
      <div aria-hidden="true" className="absolute inset-0" style={{ background: `radial-gradient(60% 55% at 50% 50%, ${glow}${dark ? "33" : "22"}, transparent 70%)` }} />
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full touch-pan-y" />

      {/* how to play with it */}
      {interactive && !reduce && (
        <p aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[88px] z-10 flex justify-center px-5 md:top-[104px]">
          <span className="inline-flex items-center gap-2 rounded-full border border-navy/10 bg-white/60 px-3.5 py-1.5 text-[11px] font-medium text-navy/70 backdrop-blur-md dark:border-white/10 dark:bg-white/5 dark:text-white/70">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:animate-none" style={{ background: glow }} />
              <span className="relative inline-flex size-2 rounded-full" style={{ background: glow }} />
            </span>
            {finePointer ? t("Move to stir the particles · click to send a ripple") : t("Tap to send a ripple")}
          </span>
        </p>
      )}

      {/* progress: which form is showing */}
      {captions.length > 1 && (
        <div aria-hidden="true" className="absolute right-5 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-2 md:right-10">
          {captions.map((_, i) => (
            <span key={i} className="block w-1 rounded-full bg-navy/70 transition-all duration-500 dark:bg-white/80" style={{ height: i === shown ? 22 : 6, opacity: i <= shown ? 0.9 : 0.25 }} />
          ))}
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-5 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:px-12 md:pb-16">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={shown}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } }}
            exit={{ opacity: 0, ...(reduce ? null : { y: -10 }), transition: { duration: 0.3, ease: "easeIn" } }}
            className="pointer-events-auto max-w-xl text-navy dark:text-white"
          >
            <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.08em]" style={{ color: dark ? glow : "#2f5aa8" }}>
              {t(cap.kicker)}
              {interactive && captions.length > 1 && (
                <span className="tabular-nums text-navy/45 dark:text-white/45">
                  {pad(shown + 1)} / {pad(captions.length)}
                </span>
              )}
            </p>
            <h2 className="mt-2 text-[clamp(2rem,6vw,3.75rem)] font-medium leading-[1.05] tracking-tight">{t(cap.title)}</h2>
            {cap.line && <p className="mt-3 max-w-md text-sm leading-relaxed text-navy/70 md:text-base dark:text-white/70">{t(cap.line)}</p>}
          </motion.div>
        </AnimatePresence>
      </div>
      </div>
    </section>
  );
}
