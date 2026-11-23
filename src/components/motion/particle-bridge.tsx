"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useMotionPreference } from "@/hooks/use-motion-preference";
import { useIsDark } from "@/hooks/use-is-dark";
import { useT } from "@/i18n/locale";
import { EASE } from "@/lib/motion";
import type { Story, StoryKind } from "@/components/three/particle-story";
import { dropBus } from "@/components/motion/liquid-reveal";
import { carryDrop as carryDropOverlay } from "@/components/motion/drop-carry";

/*
 * A particle story between two home page sections (particle-story.ts), one screen tall. It plays
 * by itself: once most of it is on screen the field runs through its five forms on a timer, one
 * caption each, then glides the page on to the next section (which opens with its own reveal).
 * With `carryDrop` (Genesis) the drop the particles end on is carried down with the glide
 * (drop-carry.ts): it falls to the centre of the next section and bursts there, and that section
 * opens from the burst (dropBus). With `dropOnLeave` (Infusion) the field holds its last shape
 * until it is time to move on, then drops out of the bottom as the page glides into the next section.
 * With `bloom` (Infusion) the story starts on the flower as a bud and unfolds it, then moves on.
 * With `interactive` (Genesis) the visitor can stir the particles with the pointer, click or tap
 * to send a ripple through them, and jump between forms from the progress rail.
 * If the visitor has already scrolled on, it doesn't pull them back; coming back replays it.
 * Reduced motion: no autoplay or glide; the last caption shows with the final form.
 */

export type Caption = { kicker: string; title: string; line?: string };

/** When each form starts (seconds from the start of play), and when the page moves on. */
const BEATS = [0, 1.7, 3.5, 5.3, 7.0];
const END = 8.4;
/** The last form: the drop (Genesis, carried on) or the falling stream (Infusion). */
const LAST = 4;
/** With `dropOnLeave`: how long the field falls before the page starts to follow it (ms). */
const DROP_LEAD = 450;
/** With `bloom`: how long the flower takes to unfold (s). */
const BLOOM_S = 2.4;

/** Back to the opening form (a bud again, with `bloom`), ready for the next visit. */
function resetStory(story: Story | null, first: number, bloom: boolean) {
  story?.jump(first);
  if (bloom) story?.grow(0);
}

export function ParticleBridge({
  id,
  kind,
  captions,
  glow,
  footer,
  hold = 0,
  carryDrop = false,
  dropOnLeave = false,
  beats = BEATS,
  chapters = [0, 1, 2, 3, 4],
  end = END,
  bloom = false,
  interactive = false,
}: {
  id: string;
  kind: StoryKind;
  /** One per beat. */
  captions: Caption[];
  /** Background glow colour behind the particles. */
  glow: string;
  /** Shown with the last caption (a call to action). */
  footer?: ReactNode;
  /** Extra seconds to stay on the last form before moving on (time to read the footer). */
  hold?: number;
  /** Carry the final drop down into the next section instead of letting it fall out of frame. */
  carryDrop?: boolean;
  /** Play the last form (the field dropping out of the bottom) as the page moves on. */
  dropOnLeave?: boolean;
  /** When each beat starts (s); one caption and one chapter per beat. */
  beats?: number[];
  /** The form each beat shows. */
  chapters?: number[];
  /** When the page moves on (s). */
  end?: number;
  /** Start on the bud of the flower and unfold it as play begins. */
  bloom?: boolean;
  /** Stir with the pointer, ripple on click / tap, and a clickable rail. */
  interactive?: boolean;
}) {
  const t = useT();
  const reduce = useMotionPreference();
  const dark = useIsDark();
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const story = useRef<Story | null>(null);
  const goTo = useRef<(i: number) => void>(() => {});
  const [step, setStep] = useState(0);
  const [finePointer, setFinePointer] = useState(true);
  const first = chapters[0];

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
    const reset = () => resetStory(story.current, first, bloom);
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || story.current) return;
        io.disconnect();
        import("@/components/three/particle-story").then(({ mountStory }) => {
          if (cancelled) return;
          story.current = mountStory(c, kind, { reduced: reduce, theme: dark ? "dark" : "light", interactive });
          // development only: lets a visual check jump a story to any form
          if (process.env.NODE_ENV === "development") ((window as unknown as { __stories?: Record<string, Story> }).__stories ??= {})[id] = story.current;
          if (reduce) story.current.jump(chapters[Math.max(0, chapters.length - 2)] ?? 3);
          else reset();
        });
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
      io.disconnect();
      host?.removeEventListener("pointermove", move);
      host?.removeEventListener("pointerleave", leave);
      host?.removeEventListener("pointerdown", down);
      host?.removeEventListener("pointerup", up);
      story.current?.dispose();
      story.current = null;
    };
    // chapters is a fixed list per story
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, kind, reduce, dark, interactive]);

  // autoplay: runs when the section is mostly on screen, resets when it leaves
  useEffect(() => {
    const el = section.current;
    if (!el || reduce) return;
    let timers: number[] = [];
    let playing = false;
    const reset = () => resetStory(story.current, first, bloom);
    const clear = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    /** Play from beat `from` (0 = the start; the rail can jump in anywhere). */
    const play = (from = 0) => {
      playing = true;
      clear();
      const t0 = beats[from] ?? 0;
      if (bloom && from === 0) story.current?.grow(1, BLOOM_S);
      beats.forEach((at, i) => {
        if (i < from) return;
        timers.push(
          window.setTimeout(() => {
            // carrying the drop / dropping on leave: the last form waits for the move on
            if (!((carryDrop || dropOnLeave) && chapters[i] === LAST)) story.current?.setChapter(chapters[i]);
            setStep(i);
          }, (at - t0) * 1000)
        );
      });
      // move on to the next section, unless the visitor has already scrolled away from this one
      timers.push(
        window.setTimeout(() => {
          const r = el.getBoundingClientRect();
          const stillHere = r.top > -innerHeight * 0.35 && r.top < innerHeight * 0.35;
          const next = el.nextElementSibling as HTMLElement | null;
          if (!stillHere || !next) return;
          if (carryDrop && canvas.current) carry(canvas.current, next);
          else if (dropOnLeave) {
            story.current?.setChapter(LAST); // the field drops out of the bottom…
            timers.push(
              window.setTimeout(
                // …and the page follows it down into the next section
                () => window.scrollTo({ top: next.getBoundingClientRect().top + scrollY, behavior: "smooth" }),
                DROP_LEAD
              )
            );
          } else window.scrollTo({ top: next.getBoundingClientRect().top + scrollY, behavior: "smooth" });
        }, (end + hold - t0) * 1000)
      );
    };
    goTo.current = (i: number) => {
      if (carrying) return;
      play(i);
    };
    // the drop's ride into the next section: handed to an overlay copy that falls and bursts there
    let carrying = false;
    let cancelRun = () => {};
    const carry = (c: HTMLCanvasElement, next: HTMLElement) => {
      const r = c.getBoundingClientRect();
      carrying = true;
      dropBus.incoming = true;
      const stop = carryDropOverlay({
        from: { x: r.left + r.width / 2, y: r.top + r.height / 2 },
        storyHeight: r.height,
        scrollTo: next.getBoundingClientRect().top + scrollY,
        dark,
        small: innerWidth < 768,
        onCancel: () => {
          dropBus.cancel(); // the section opens anyway
          carrying = false;
          c.style.opacity = "";
        },
        onLand: (x, y) => {
          dropBus.land(x, y);
          carrying = false;
          c.style.opacity = "";
          reset(); // back to the start for the next visit (it's off screen now)
        },
      });
      c.style.opacity = "0"; // the copy takes over in the same frame
      cancelRun = () => {
        stop();
        c.style.opacity = "";
        carrying = false;
      };
    };

    const io = new IntersectionObserver(
      ([e]) => {
        if (e.intersectionRatio >= 0.6 && !playing) play();
        else if (e.intersectionRatio < 0.05 && playing) {
          // gone: reset, so coming back plays it again
          playing = false;
          clear();
          if (!carrying) reset(); // not while the drop is still falling
          setStep(0);
        }
      },
      { threshold: [0, 0.05, 0.6] }
    );
    io.observe(el);
    return () => {
      clear();
      io.disconnect();
      cancelRun();
      goTo.current = () => {};
      dropBus.incoming = false;
    };
    // beats / chapters are fixed lists per story
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, hold, end, bloom, captions.length, carryDrop, dropOnLeave, dark]);

  // reduced motion: no autoplay, the story is shown at its last caption
  const shown = reduce ? captions.length - 1 : step;
  const cap = captions[shown];
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <section
      ref={section}
      id={id}
      aria-label={t(captions[captions.length - 1].kicker)}
      className={`relative h-svh min-h-[560px] overflow-hidden ${interactive && !reduce ? "cursor-crosshair" : ""}`}
      // the home page's one surface, the same as the sections above and below, in either theme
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

      {/* progress: which form is playing (interactive: a rail of buttons to jump between forms) */}
      {captions.length > 1 &&
        (interactive && !reduce ? (
          <nav aria-label={t("Story steps")} className="absolute right-3 top-1/2 z-10 flex -translate-y-1/2 flex-col items-end gap-1 md:right-8">
            {captions.map((c, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo.current(i)}
                aria-label={t(c.title)}
                aria-current={i === shown ? "step" : undefined}
                className="group flex min-h-7 items-center gap-3 rounded-full py-1 pl-3 pr-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
              >
                <span className={`hidden text-[11px] font-medium text-navy/70 transition-opacity duration-300 md:block dark:text-white/75 ${i === shown ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"}`}>
                  {pad(i + 1)} · {t(c.title)}
                </span>
                <span className="block w-1 rounded-full bg-navy/70 transition-all duration-500 group-hover:bg-brand-500 dark:bg-white/80" style={{ height: i === shown ? 22 : 8, opacity: i <= shown ? 0.9 : 0.3 }} />
              </button>
            ))}
          </nav>
        ) : (
          <div aria-hidden="true" className="absolute right-5 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-2 md:right-10">
            {captions.map((_, i) => (
              <span key={i} className="block w-1 rounded-full bg-navy/70 transition-all duration-500 dark:bg-white/80" style={{ height: i === shown ? 22 : 6, opacity: i <= shown ? 0.9 : 0.25 }} />
            ))}
          </div>
        ))}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-5 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:px-12 md:pb-16">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={shown}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 18, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -12, filter: "blur(6px)" }}
            transition={{ duration: 0.5, ease: EASE }}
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
            {shown === captions.length - 1 && footer}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
