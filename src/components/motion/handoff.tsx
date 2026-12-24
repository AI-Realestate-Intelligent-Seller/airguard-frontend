"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "motion/react";
import { useSoftProgress } from "@/hooks/use-soft-progress";
import { useMotionPreference } from "@/hooks/use-motion-preference";
import { useIsDark } from "@/hooks/use-is-dark";
import { useT } from "@/i18n/locale";
import { glideTo, isGliding } from "@/lib/glide";
import { whenPrepared } from "@/lib/stage-work";

/*
 * A pinned handoff between two home page sections, in the style of the language switch
 * (locale-curtain.tsx): a glass curtain sweeps across the screen, carries a short statement of
 * how the two sections relate, then sweeps off the other side.
 *
 * When the visitor reaches the end of `children`, it holds in place (pinned by its bottom edge,
 * so a section taller than the screen shows its last screen) for 1.5 screens of scrolling, all
 * in step with the scroll:
 *   0    – 0.3   the curtain sweeps in from the left over the held section
 *   0.12 – 0.76  two words appear and join ("Health" → "Wellness"), then one line explains the link
 *   0.3  – 1     behind the curtain, `next` scrolls up over the held section
 *   0.76 – 1     the curtain sweeps off to the right, uncovering `next`, now in place
 * The curtain is glass over the page's own surface (light, or navy in dark mode), so the page
 * keeps one theme. Reduced motion: the two sections simply follow each other.
 *
 * It plays itself in two moves: as soon as the visitor scrolls into the hold, the page glides until
 * the curtain covers the screen and its words are up (PARK), and rests there while they are read and
 * the 3D models close by get ready (whenPrepared). Building those freezes the page for a moment,
 * which can't be seen while nothing moves. Then it glides on and the curtain sweeps off, with
 * `next` at the top of the screen (where the Genesis story, or the Book Store, takes over).
 * Manual scrolling in either direction takes priority; if it stops part way, the page glides
 * on in the direction it was going, so the curtain is never left half drawn.
 */
const HOLD_SVH = 150; // desktop; phones hold 120 (keep in step with the spacer); `next` overlaps the last 100

/** Where in the hold the page rests: the curtain covers the screen and every word is up. */
const PARK = 0.48;
/** Where the curtain starts to sweep off: late, so `next` has nearly stopped rising by the time it shows. */
const OFF = 0.76;
/** How long the moves up to PARK and on from it take (ms). */
const IN_MS = 3000;
const OUT_MS = 3000;
/** The rest: long enough to read the line, and at most this long for the models to get ready (ms). */
const READ_MS = 2400;
const WAIT_MS = 7000;
/** How long the scroll must rest part way (ms) before the page finishes the move, and how long going back takes. */
const REST_MS = 260;
const BACK_MS = 2600;
/** Where in the hold the self-play starts (just after the curtain begins to appear). */
const AUTO_FROM = 0.015;
/** Any of these while the page rests hands control straight back to the visitor. */
const INPUTS = ["wheel", "touchmove", "keydown", "pointerdown"] as const;
const easeInOut = (k: number) => k * k * (3 - 2 * k);
const clamp01 = (k: number) => Math.min(1, Math.max(0, k));

/**
 * Where the curtain is (% of its width) for a point (0–1) of the hold: in from the left, then off
 * to the right. Its contents are shifted back by the same amount, so they stay still while its edge
 * sweeps over them: the look of a clip, but moved by the compositor with nothing to repaint.
 */
function curtainX(v: number) {
  if (v < 0.3) return -100 + 100 * easeInOut(clamp01(v / 0.3));
  if (v < OFF) return 0;
  return 100 * easeInOut(clamp01((v - OFF) / (1 - OFF)));
}

/** Bubbles: [left %, top %, size px], fixed so the server and client agree. */
const FAR = [[8, 22, 8], [21, 74, 6], [36, 14, 5], [58, 86, 7], [72, 20, 6], [90, 58, 8]];
const NEAR = [[14, 52, 16], [30, 88, 11], [67, 72, 13], [84, 34, 18], [94, 82, 10]];
function Bubbles({ at, y, color, opacity }: { at: number[][]; y: MotionValue<string>; color: string; opacity: number }) {
  return (
    <motion.div style={{ y, opacity }} className="absolute inset-0 will-change-transform">
      {at.map(([left, top, size]) => (
        <span
          key={left}
          className="absolute rounded-full"
          style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, background: `radial-gradient(circle at 32% 30%, #ffffffcc, ${color}66 45%, ${color})` }}
        />
      ))}
    </motion.div>
  );
}

/** One piece of the curtain's words, starting at `from`: fades up, holds, fades on. */
function useWordIn(p: MotionValue<number>, from: number) {
  const at = [from, from + 0.08, 0.62, OFF];
  const opacity = useTransform(p, at, [0, 1, 1, 0]);
  const y = useTransform(p, at, ["0.4em", "0em", "0em", "-0.3em"]);
  return { opacity, y };
}

export function Handoff({
  children,
  next,
  eyebrow,
  from,
  to,
  accent,
  accentInk,
  line,
}: {
  children: ReactNode;
  next: ReactNode;
  eyebrow: string;
  /** The word for the section being left. */
  from: string;
  /** The word for the section arriving. */
  to: string;
  /** The arriving brand's colour, lightened to read on navy (dark mode). */
  accent: string;
  /** The same colour, deep enough to read on the light glass (light mode). */
  accentInk: string;
  /** One sentence on how the two relate. */
  line: string;
}) {
  const reduce = useMotionPreference();
  const dark = useIsDark();
  const tone = dark ? accent : accentInk;
  const t = useT();
  const heldRef = useRef<HTMLDivElement>(null);
  const holdRef = useRef<HTMLDivElement>(null);
  // Sticky offset that pins the held section by its bottom edge: min(0, screen − its height).
  const [top, setTop] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the curtain portals into <body>, which only exists on the client
    setMounted(true);
    const el = heldRef.current;
    if (!el || reduce) return;
    const measure = () => setTop(Math.min(0, window.innerHeight - el.offsetHeight));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [reduce]);

  // 0 when the held section's bottom meets the bottom of the screen, 1 when `next` reaches the top.
  const { scrollYProgress: p } = useScroll({ target: holdRef, offset: ["start end", "end end"] });
  // What is drawn follows it softly: the curtain travels several times further than the page does.
  const drawn = useSoftProgress(p);
  const x = useTransform(drawn, (v) => `${curtainX(v).toFixed(3)}%`);
  const stay = useTransform(drawn, (v) => `${(-curtainX(v)).toFixed(3)}%`);
  const visibility = useTransform(drawn, (v) => (v > 0.001 && v < 0.999 ? "visible" : "hidden"));
  const eyebrowIn = useWordIn(drawn, 0.12);
  const fromIn = useWordIn(drawn, 0.15);
  const join = useTransform(drawn, [0.2, 0.28, 0.62, OFF], [0, 1, 1, 0]);
  const arrowHead = useTransform(drawn, [0.26, 0.3, 0.62, OFF], [0, 1, 1, 0]);
  const toIn = useWordIn(drawn, 0.24);
  const lineIn = useWordIn(drawn, 0.3);
  // two layers of small bubbles rise with the scroll, the nearer one faster
  const farY = useTransform(drawn, [0, 1], ["14%", "-14%"]);
  const nearY = useTransform(drawn, [0, 1], ["38%", "-38%"]);

  // Self-play: once the hold starts (scrolling down into it), play through to its end. It arms
  // again when the visitor goes back above the hold.
  const auto = useRef<{ armed: boolean; last: number; parked: boolean; stop: (() => void) | null; rest: () => void }>({ armed: true, last: 0, parked: false, stop: null, rest: () => {} });
  /** Resting on the curtain while the next section gets ready. */
  const [loading, setLoading] = useState(false);

  /** Glide down from wherever the hold is now to its end, resting at PARK on the way. */
  const playOn = useCallback(() => {
    const a = auto.current;
    const hold = holdRef.current;
    if (!hold) return;
    a.stop?.();
    // the scroll position for a point (0–1) of the hold; at 1 `next` sits at the top of the screen
    const at = (k: number) => () => {
      const r = hold.getBoundingClientRect();
      return window.scrollY + r.bottom - window.innerHeight - (1 - k) * r.height;
    };
    const out = () => {
      a.stop = glideTo(at(1), Math.max(700, (OUT_MS * (1 - p.get())) / (1 - PARK)), (finished) => {
        a.stop = null;
        if (!finished) a.rest();
      });
    };
    const park = () => {
      let over = false;
      const end = () => {
        over = true;
        a.parked = false;
        a.stop = null;
        setLoading(false);
        INPUTS.forEach((type) => window.removeEventListener(type, takeOver));
      };
      const takeOver = () => {
        end();
        a.rest();
      };
      a.parked = true;
      a.stop = end;
      setLoading(true);
      INPUTS.forEach((type) => window.addEventListener(type, takeOver, { passive: true }));
      const read = new Promise((r) => setTimeout(r, READ_MS));
      // models start on their own once the page has been still a moment, and say so before `read` is over
      void read.then(() => whenPrepared(WAIT_MS - READ_MS, () => over)).then(() => {
        if (over) return;
        end();
        out();
      });
    };
    const v = p.get();
    if (v >= PARK) return out();
    a.stop = glideTo(at(PARK), Math.max(500, (IN_MS * (PARK - v)) / PARK), (finished) => {
      a.stop = null;
      if (finished) park();
      else a.rest(); // the scroll that cut it short may already be over
    });
  }, [p]);

  useMotionValueEvent(p, "change", (v) => {
    const a = auto.current;
    const down = v > a.last;
    a.last = v;
    if (reduce) return;
    heldRef.current?.toggleAttribute("data-covered", v >= 0.3); // see stage-work.ts
    if (v <= 0.001 && !a.stop) a.armed = true;
    if (!a.armed || !down || v < AUTO_FROM || v > 0.6) return;
    a.armed = false;
    playOn();
  });

  // If the visitor takes over and then stops part way, finish the move for them.
  useEffect(() => {
    if (reduce) return;
    const a = auto.current;
    let timer = 0;
    let lastY = window.scrollY;
    let down = true;
    let held = false; // a finger or the scrollbar is still down
    const settle = () => {
      const hold = holdRef.current;
      const v = p.get();
      if (!hold || held || a.parked || isGliding() || v <= AUTO_FROM || v >= 0.985) return;
      if (down) return playOn();
      const top = () => window.scrollY + hold.getBoundingClientRect().top - window.innerHeight;
      a.stop = glideTo(top, Math.max(700, BACK_MS * v), (finished) => {
        a.stop = null;
        if (!finished) wait();
        else a.armed = true; // back above the hold: ready to play again
      });
    };
    const wait = () => {
      clearTimeout(timer);
      timer = window.setTimeout(settle, REST_MS);
    };
    a.rest = wait;
    const onScroll = () => {
      const y = window.scrollY;
      if (y !== lastY) down = y > lastY;
      lastY = y;
      const v = p.get();
      if (!isGliding() && v > 0 && v < 1) wait();
    };
    const press = () => (held = true);
    const release = () => {
      held = false;
      const v = p.get();
      if (v > 0 && v < 1) wait();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointerdown", press, { passive: true });
    window.addEventListener("touchstart", press, { passive: true });
    window.addEventListener("touchend", release, { passive: true });
    window.addEventListener("touchcancel", release, { passive: true });
    window.addEventListener("pointerup", release, { passive: true });
    return () => {
      a.rest = () => {};
      a.stop?.();
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("touchstart", press);
      window.removeEventListener("touchend", release);
      window.removeEventListener("touchcancel", release);
      window.removeEventListener("pointerup", release);
    };
  }, [p, reduce, playOn]);

  if (reduce) {
    return (
      <>
        {children}
        {next}
      </>
    );
  }

  const curtain = (
    <motion.div
      aria-hidden="true"
      data-no-translate
      style={{ x, visibility }}
      className="pointer-events-none fixed inset-0 z-[90] overflow-hidden will-change-transform"
    >
      <motion.div style={{ x: stay }} className="absolute inset-0 grid place-items-center bg-[color-mix(in_srgb,var(--home-wash)_93%,transparent)] will-change-transform">
      {/* aurora light behind the glass, as in the language switch (gradients, not blurs: far cheaper to draw) */}
      <div className="absolute inset-0 bg-[radial-gradient(45vmax_45vmax_at_5%_60%,#4067b140,transparent),radial-gradient(40vmax_40vmax_at_100%_75%,#7fd1e840,transparent)] dark:bg-[radial-gradient(45vmax_45vmax_at_5%_60%,#4067b180,transparent),radial-gradient(40vmax_40vmax_at_100%_75%,#7fd1e84d,transparent)]" />
      <Bubbles at={FAR} y={farY} color={tone} opacity={0.35} />
      <Bubbles at={NEAR} y={nearY} color={tone} opacity={0.55} />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center px-6 text-center">
        <motion.p style={eyebrowIn} className="text-xs font-medium uppercase tracking-[0.08em] text-navy/60 sm:text-sm">
          {t(eyebrow)}
        </motion.p>
        <div className="mt-4 flex max-w-full items-center justify-center gap-2 sm:gap-3 md:gap-5">
          <motion.span style={fromIn} className="inline-block text-[clamp(2rem,8vw,4.5rem)] font-semibold leading-none tracking-tight text-navy">
            {t(from)}
          </motion.span>
          {/* an arrow from one word to the other: the shaft draws itself, then the head */}
          <svg viewBox="0 0 80 24" fill="none" className="h-4 w-8 shrink-0 overflow-visible sm:h-5 sm:w-12 md:h-7 md:w-20 rtl:-scale-x-100">
            <defs>
              {/* userSpaceOnUse: a bounding-box gradient can't paint a perfectly horizontal line (its box has no height) */}
              <linearGradient id={`handoff-arrow-${to}`} gradientUnits="userSpaceOnUse" x1="2" x2="76" y1="12" y2="12">
                <stop offset="0%" stopColor={tone} stopOpacity="0.45" />
                <stop offset="100%" stopColor={tone} />
              </linearGradient>
            </defs>
            <motion.path
              d="M2 12 H75"
              stroke={`url(#handoff-arrow-${to})`}
              strokeWidth="2.5"
              strokeLinecap="round"
              style={{ pathLength: join }}
            />
            <motion.path
              d="M66 5 L76 12 L66 19"
              stroke={tone}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ pathLength: arrowHead, opacity: arrowHead }}
            />
          </svg>
          <motion.span style={{ ...toIn, color: tone }} className="inline-block text-[clamp(2rem,8vw,4.5rem)] font-semibold leading-none tracking-tight">
            {t(to)}
          </motion.span>
        </div>
        <motion.p style={lineIn} className="mt-5 max-w-xl text-balance text-sm leading-relaxed text-navy/75 sm:text-base md:text-lg">
          {t(line)}
        </motion.p>
        {/* while the next section gets ready; a CSS animation, so it keeps moving when the page is busy */}
        <span className={`mt-7 block h-0.5 w-28 overflow-hidden rounded-full bg-navy/10 transition-opacity duration-300 ${loading ? "opacity-100" : "opacity-0"}`}>
          {loading && <span className="handoff-load block h-full w-2/5 rounded-full" style={{ background: tone }} />}
        </span>
      </div>
      </motion.div>
    </motion.div>
  );

  return (
    <>
      <div className="relative">
        <div ref={heldRef} className={top === null ? "relative z-30" : "sticky z-30"} style={top === null ? undefined : { top }}>
          {children}
        </div>
        {/* the hold: the curtain sweeps in, then one screen while `next` rises behind it */}
        <div ref={holdRef} aria-hidden="true" className="h-[120svh] md:h-[150svh]" data-hold-svh={HOLD_SVH} />
      </div>

      <div className="relative z-[35] -mt-[100svh]">{next}</div>

      {mounted && createPortal(curtain, document.body)}
    </>
  );
}
