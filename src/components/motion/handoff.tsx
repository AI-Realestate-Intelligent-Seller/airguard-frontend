"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "motion/react";
import { useMotionPreference } from "@/hooks/use-motion-preference";
import { useIsDark } from "@/hooks/use-is-dark";
import { useT } from "@/i18n/locale";
import { glideTo } from "@/lib/glide";

/*
 * A pinned handoff between two home page sections, in the style of the language switch
 * (locale-curtain.tsx): a glass curtain sweeps across the screen, carries a short statement of
 * how the two sections relate, then sweeps off the other side.
 *
 * When the visitor reaches the end of `children`, it holds in place (pinned by its bottom edge,
 * so a section taller than the screen shows its last screen) for 1.5 screens of scrolling, all
 * in step with the scroll:
 *   0    – 0.3   the curtain sweeps in from the left over the held section
 *   0.15 – 0.66  two words appear and join ("Health" → "Wellness"), then one line explains the link
 *   0.3  – 1     behind the curtain, `next` scrolls up over the held section
 *   0.7  – 1     the curtain sweeps off to the right, uncovering `next`, now in place
 * The curtain is glass over the page's own surface (light, or navy in dark mode), so the page
 * keeps one theme. Reduced motion: the two sections simply follow each other.
 *
 * It plays itself: as soon as the visitor scrolls into the hold, the page glides through it
 * (AUTO_MS), so the curtain sweeps in, says its piece and sweeps off without more scrolling, and
 * `next` arrives at the top of the screen (where the Genesis story, or the Book Store, takes
 * over). Scrolling on down rides along; scrolling back up hands control straight back.
 */
const HOLD_SVH = 150; // desktop; phones hold 120 (keep in step with the spacer); `next` overlaps the last 100

/** How long the hold takes to play itself (ms). */
const AUTO_MS = 3400;
/** Where in the hold the self-play starts (just after the curtain begins to appear). */
const AUTO_FROM = 0.015;
const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const clamp01 = (k: number) => Math.min(1, Math.max(0, k));

/** The curtain's clip for a point (0–1) of the hold: in from the left, then off to the right. */
function curtainClip(v: number) {
  if (v < 0.3) return `inset(0 ${(100 - 100 * easeInOut(clamp01(v / 0.3))).toFixed(2)}% 0 0)`;
  if (v < 0.7) return "inset(0 0 0 0)";
  return `inset(0 0 0 ${(100 * easeInOut(clamp01((v - 0.7) / 0.3))).toFixed(2)}%)`;
}

/** One piece of the curtain's words, starting at `from`: blurs in, holds, blurs out. */
function useWordIn(p: MotionValue<number>, from: number) {
  const at = [from, from + 0.08, 0.58, 0.66];
  const opacity = useTransform(p, at, [0, 1, 1, 0]);
  const y = useTransform(p, at, ["0.4em", "0em", "0em", "-0.3em"]);
  const filter = useTransform(p, at, ["blur(10px)", "blur(0px)", "blur(0px)", "blur(8px)"]);
  return { opacity, y, filter };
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
  const clipPath = useTransform(p, curtainClip);
  const visibility = useTransform(p, (v) => (v > 0.001 && v < 0.999 ? "visible" : "hidden"));
  const eyebrowIn = useWordIn(p, 0.15);
  const fromIn = useWordIn(p, 0.2);
  const join = useTransform(p, [0.27, 0.35, 0.58, 0.66], [0, 1, 1, 0]);
  const arrowHead = useTransform(p, [0.33, 0.37, 0.58, 0.66], [0, 1, 1, 0]);
  const toIn = useWordIn(p, 0.32);
  const lineIn = useWordIn(p, 0.4);

  // Self-play: once the hold starts (scrolling down into it), glide through to its end. It arms
  // again when the visitor goes back above the hold.
  const auto = useRef<{ armed: boolean; last: number; stop: (() => void) | null }>({ armed: true, last: 0, stop: null });
  useMotionValueEvent(p, "change", (v) => {
    const a = auto.current;
    const down = v > a.last;
    a.last = v;
    if (reduce) return;
    if (v <= 0.001 && !a.stop) a.armed = true;
    if (!a.armed || !down || v < AUTO_FROM || v > 0.6) return;
    const hold = holdRef.current;
    if (!hold) return;
    a.armed = false;
    // the end of the hold: its bottom at the bottom of the screen (`next` then sits at the top)
    const end = () => {
      const r = hold.getBoundingClientRect();
      return window.scrollY + r.bottom - window.innerHeight;
    };
    a.stop = glideTo(end, AUTO_MS * (1 - v), () => (a.stop = null));
  });
  useEffect(() => () => auto.current.stop?.(), []);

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
      style={{ clipPath, visibility }}
      className="pointer-events-none fixed inset-0 z-[90] grid place-items-center overflow-hidden bg-[color-mix(in_srgb,var(--home-wash)_82%,transparent)] backdrop-blur-2xl"
    >
      {/* aurora light behind the glass, as in the language switch */}
      <div className="absolute -left-1/4 top-1/4 size-[60vmax] rounded-full bg-[#4067b1]/25 blur-[120px] dark:bg-[#4067b1]/50" />
      <div className="absolute -right-1/4 bottom-0 size-[50vmax] rounded-full bg-[#7fd1e8]/25 blur-[120px] dark:bg-[#7fd1e8]/30" />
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
      </div>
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
