"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { visibleFrames } from "@/components/three/render-loop";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ArrowUpRight, X } from "lucide-react";
import { ringBrandLabel, ringCards, type RingCard } from "@/data/hero-ring";
import { cn } from "@/lib/utils";
import { EASE } from "@/lib/motion";

/*
 * The hero's product gallery, behind the headline, after the "ArcFlow" style of gallery.
 *
 * Opening (plays once the site intro has lifted):
 *   gather   0 – 0.8 s    the cards fly in and gather into one loose stack in the middle
 *   circle   0.7 – 2.6 s  they fan out into a circle, every card a spoke, and the circle turns once
 *   found    2.4 – 3.2 s  one card (the one that will sit in the middle of the arc) leaves the
 *                         circle, comes to the centre and stands forward
 *   open     3.2 – 4.6 s  the circle opens out into the arc around it, and the hero's words appear
 *                         (onReveal) as it does
 * Then the arc: tall cards on the inside of a wide curve (the edges come toward the viewer, turn
 * in and lift a little), flowing sideways by itself, slowing under the pointer, dragged or swiped
 * with momentum. Clicking a card (not dragging) opens its preview: the product, its name and a
 * short description, with a link to it. Reduced motion: no opening and no drift.
 *
 * Geometry lives on a fixed design box scaled to the hero; every card is positioned straight
 * from one animation loop.
 */

const CARD_W = 240;
const CARD_H = 340;
const GAP = 30; // between cards along the arc, design px
const R = 1500; // radius of the curve
const STEP = ((CARD_W + GAP) / R) * (180 / Math.PI); // degrees per card
const COUNT = Math.ceil(360 / STEP);
const SPAN = 46; // degrees either side of the middle that are drawn
const FADE_FROM = 34;
const LIFT = 0.32; // how much the edges rise (× their depth)
const BASE_SPEED = -2.6; // deg/s
const HOVER_SPEED = -0.6;
const DRAG_GAIN = 0.05; // degrees per design px dragged
const DESIGN_H = CARD_H + 120;
/** The opening's circle: radius (design px) and card scale. */
const CIRCLE_R = 300;
const CIRCLE_SCALE = 0.62;
const INTRO_END = 4.6; // s
/** After the site intro: wait for its overlay to have mostly faded, or the gathering plays unseen (ms). */
const AFTER_INTRO = 550;
/** When the hero's words are told to appear (s into the opening). */
const TEXT_AT = 3.4;

/** Each brand's accent and studio surface (as on the old ring, so the brands read the same everywhere). */
const BRAND_STYLE: Record<RingCard["brand"], { tint: string; accent: string }> = {
  airguard: { tint: "#dce8f7", accent: "#2e528d" },
  "king-hydrogen": { tint: "#eee4d4", accent: "#755526" },
  "arcane-herb": { tint: "#e2e9da", accent: "#415d3d" },
  books: { tint: "#e7e2f0", accent: "#594675" },
};

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const easeInOut = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Shortest turn from angle a to angle b (degrees). */
const lerpAngle = (a: number, b: number, t: number) => a + ((((b - a + 540) % 360) - 180) * t);

type Pose = { x: number; y: number; z: number; ry: number; rz: number; s: number; o: number };
const mix = (p: Pose, q: Pose, t: number): Pose => ({
  x: lerp(p.x, q.x, t),
  y: lerp(p.y, q.y, t),
  z: lerp(p.z, q.z, t),
  ry: lerp(p.ry, q.ry, t),
  rz: lerpAngle(p.rz, q.rz, t),
  s: lerp(p.s, q.s, t),
  o: lerp(p.o, q.o, t),
});

/** On the arc, `a` degrees from the middle. */
function arcPose(a: number): Pose {
  const abs = Math.abs(a);
  const r = (a * Math.PI) / 180;
  const depth = R * (1 - Math.cos(r)); // edges come toward the viewer
  const edge = abs > SPAN ? 0 : abs > FADE_FROM ? 1 - (abs - FADE_FROM) / (SPAN - FADE_FROM) : 1;
  return { x: R * Math.sin(r), y: -depth * LIFT, z: depth, ry: -a, rz: a * 0.18, s: 1, o: edge };
}

function Card({ card }: { card: RingCard }) {
  const st = BRAND_STYLE[card.brand];
  const book = card.brand === "books";
  return (
    <div className="hero-card-content" style={{ "--card-tint": st.tint, "--card-accent": st.accent } as CSSProperties}>
      <div className="hero-card-copy">
        <p className="hero-card-brand">{ringBrandLabel[card.brand]}</p>
        <p className="hero-card-title">{card.title}</p>
        <p className="hero-card-note">{card.note}</p>
      </div>
      <div className="hero-card-art">
        <div className={cn("hero-card-image", book && "hero-card-image-book")}>
          <Image
            src={card.src}
            alt=""
            fill
            sizes="240px"
            quality={90}
            loading="eager"
            draggable={false}
            className={book ? "object-contain" : "object-contain mix-blend-multiply"}
          />
        </div>
      </div>
      <div className="hero-card-footer">
        <span>View</span>
        <span className="hero-card-arrow">
          <ArrowUpRight aria-hidden="true" size={13} />
        </span>
      </div>
    </div>
  );
}

/** The card's preview: the product, its name and a short description, opening from the card. */
function Preview({ card, origin, onClose }: { card: RingCard; origin: { x: number; y: number }; onClose: () => void }) {
  const st = BRAND_STYLE[card.brand];
  const book = card.brand === "books";
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      root.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <motion.div
      className="fixed inset-0 z-[110] grid place-items-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      <button type="button" aria-label="Close preview" tabIndex={-1} onClick={onClose} className="absolute inset-0 cursor-default bg-navy/35 backdrop-blur-md" />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="hero-preview-title"
        className="relative grid w-full max-w-[760px] overflow-hidden rounded-[28px] bg-white shadow-[0_40px_90px_-30px_rgba(23,34,54,0.6)] sm:grid-cols-[1fr_1.05fr] dark:bg-[#16223a]"
        style={{ transformOrigin: `${origin.x}px ${origin.y}px`, "--card-tint": st.tint, "--card-accent": st.accent } as CSSProperties}
        initial={{ opacity: 0, scale: 0.6, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.85, y: 20 }}
        transition={{ duration: 0.5, ease: EASE }}
      >
        <div className="relative aspect-[4/3] sm:aspect-auto sm:min-h-[380px]" style={{ background: `radial-gradient(ellipse at 48% 30%, #fff, ${st.tint})` }}>
          <Image src={card.src} alt={card.title} fill sizes="(min-width: 640px) 380px, 90vw" className={cn(book ? "object-contain p-10" : "object-contain p-8 mix-blend-multiply")} />
        </div>
        <div className="flex flex-col p-6 sm:p-8">
          <p className="text-xs font-medium uppercase tracking-[0.08em]" style={{ color: st.accent }}>
            {ringBrandLabel[card.brand]}
          </p>
          <h2 id="hero-preview-title" className="mt-2 text-3xl font-medium tracking-tight text-navy dark:text-white">
            {card.title}
          </h2>
          <p className="mt-1 text-sm font-medium text-navy/55 dark:text-white/55">{card.note}</p>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">{card.description}</p>
          <div className="mt-auto flex flex-wrap gap-3 pt-6">
            <Link
              href={card.href}
              onClick={onClose}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full px-6 text-sm font-medium text-white transition-[filter] hover:brightness-110"
              style={{ background: st.accent }}
            >
              View product
              <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close preview"
          className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-white/85 text-navy shadow-sm backdrop-blur-md transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-brand-500 dark:bg-white/10 dark:text-white"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </motion.div>
    </motion.div>
  );
}

export function HeroArc({
  reducedMotion,
  paused,
  onReveal,
  className,
}: {
  reducedMotion: boolean;
  paused: boolean;
  /** Called once, as the arc opens: the hero's words appear then. */
  onReveal?: () => void;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [preview, setPreview] = useState<{ card: RingCard; origin: { x: number; y: number } } | null>(null);
  const [mounted, setMounted] = useState(false);
  const closePreview = useCallback(() => setPreview(null), []);
  const s = useRef({
    phase: 0, // a card in the very middle of the arc: the one that is "found"
    vel: 0,
    target: BASE_SPEED,
    k: 1,
    /** The opening's circle, sized to the screen (design px), and its card scale. */
    circleR: CIRCLE_R,
    circleS: CIRCLE_SCALE,
    /** When the opening started (ms), or null while the site intro is still up. */
    born: null as number | null,
    /** The cards in the opening, left to right along the arc, and where each sits on the arc. */
    cast: [] as { i: number; a: number }[],
    /** The opening has finished: the arc can be dragged and its cards previewed. */
    open: false,
    drag: null as null | { x: number; phase: number; lastX: number; lastT: number; v: number },
    moved: false,
  });
  const flags = useRef({ reducedMotion, paused, onReveal });
  useEffect(() => {
    // the arc rests behind an open preview (its blurred backdrop would be redrawn for every step)
    flags.current = { reducedMotion, paused: paused || !!preview, onReveal };
  }, [reducedMotion, paused, preview, onReveal]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the preview portals into <body>, which only exists on the client
    setMounted(true);
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const st = s.current;

    // The cards the opening uses: the ones that end up on the visible arc.
    const angleOf = (i: number) => (((i * STEP + st.phase) % 360) + 540) % 360 - 180;
    st.cast = Array.from({ length: COUNT }, (_, i) => ({ i, a: angleOf(i) }))
      .filter((c) => Math.abs(c.a) <= SPAN)
      .sort((p, q) => p.a - q.a);
    const castIndex = new Map(st.cast.map((c, j) => [c.i, j]));
    const m = st.cast.length;
    // the card that is "found": the one that will sit nearest the middle of the arc
    const featured = st.cast.reduce((best, c) => (Math.abs(c.a) < Math.abs(best.a) ? c : best), st.cast[0])?.i ?? -1;
    let revealed = false;

    // Start the opening once the site intro has lifted (it covers the page on a first visit).
    const start = (wait = 0) => {
      if (st.born === null) st.born = performance.now() + wait;
    };
    let mo: MutationObserver | null = null;
    const intro = wrap.closest<HTMLElement>(".ag-intro-content");
    // Asked of the browser directly: the shared hook reports "reduced" on the very first render
    // (its server value), which would skip the opening for everyone.
    const reducedNow = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedNow) st.born = -1e9;
    else if (!intro || intro.dataset.phase !== "intro") start();
    else {
      mo = new MutationObserver(() => intro.dataset.phase !== "intro" && start(AFTER_INTRO));
      mo.observe(intro, { attributes: true, attributeFilter: ["data-phase"] });
    }

    const place = (now: number) => {
      const t = st.born === null ? 0 : (now - st.born) / 1000;
      const opening = st.born === null || t < INTRO_END;
      for (let i = 0; i < COUNT; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        let pose: Pose;
        if (opening) {
          const j = castIndex.get(i);
          if (j === undefined || st.born === null) {
            if (el.style.visibility !== "hidden") el.style.visibility = "hidden";
            continue;
          }
          // gather: in from below into one loose stack
          const jitter = Math.sin(i * 12.9898) * 10;
          const enter: Pose = { x: jitter * 14, y: 420, z: 0, ry: 0, rz: jitter * 2, s: 0.4, o: 0 };
          const stack: Pose = { x: (j - m / 2) * 4, y: -j * 2, z: j * 2, ry: 0, rz: jitter * 0.8, s: st.circleS * 0.92, o: 1 };
          // circle: a spoke each, the circle turning once
          const spin = 360 * smooth((t - 0.7) / 1.9); // an even turn
          const ang = -160 + (320 * j) / Math.max(1, m - 1) + spin;
          const ar = (ang * Math.PI) / 180;
          const circle: Pose = { x: st.circleR * Math.sin(ar), y: -st.circleR * Math.cos(ar), z: 0, ry: 0, rz: ang, s: st.circleS, o: 1 };
          const arc = arcPose(st.cast[j].a);
          const g = smooth((t - j * 0.03) / 0.8);
          const c = smooth((t - 0.75) / 0.75);
          const inCircle = mix(mix(enter, stack, g), circle, c);
          if (i === featured) {
            // found: out of the circle to the centre, standing forward, then into its place on the arc
            const front: Pose = { x: 0, y: 0, z: 160, ry: 0, rz: 0, s: 1.04, o: 1 };
            const f = easeInOut((t - 2.4) / 0.75);
            const o = smooth((t - 3.3) / 1.2);
            pose = mix(mix(inCircle, front, f), arc, o);
          } else {
            const o = smooth((t - 3.2 - (Math.abs(st.cast[j].a) / SPAN) * 0.15) / 1.2);
            pose = mix(inCircle, arc, o);
          }
        } else {
          const a = angleOf(i);
          if (Math.abs(a) > SPAN + STEP) {
            if (el.style.visibility !== "hidden") el.style.visibility = "hidden";
            continue;
          }
          pose = arcPose(a);
        }
        el.style.visibility = "visible";
        el.style.transform = `translate3d(${pose.x.toFixed(1)}px, ${pose.y.toFixed(1)}px, ${pose.z.toFixed(1)}px) rotateY(${pose.ry.toFixed(2)}deg) rotateZ(${pose.rz.toFixed(2)}deg) scale(${pose.s.toFixed(3)}) scale(var(--hero-card-pop, 1))`;
        el.style.opacity = pose.o.toFixed(3);
        el.style.zIndex = opening ? String(i === featured ? 300 : 100 + (castIndex.get(i) ?? 0)) : "";
      }
    };

    // Fit the design box to the hero: height sets the scale, within limits so the cards never get small.
    const fit = () => {
      const h = wrap.clientHeight;
      const w = wrap.clientWidth;
      const k = Math.max(0.6, Math.min(1.15, (h * 0.8) / DESIGN_H, w < 640 ? 1.05 : 1.15));
      st.k = k;
      // the opening's circle fits the screen's width (phones get a tighter, smaller wreath)
      st.circleS = w < 640 ? 0.5 : CIRCLE_SCALE;
      st.circleR = Math.min(CIRCLE_R, (w / k) * 0.34);
      wrap.style.setProperty("--arc-k", k.toFixed(4));
    };
    fit();
    place(performance.now());
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);

    const stopFrames = visibleFrames(wrap, (dt, now) => {
      const { reducedMotion: rm, paused: p } = flags.current;
      const done = st.born !== null && (now - st.born) / 1000 >= INTRO_END;
      st.open = done;
      if (!revealed && st.born !== null && (now - st.born) / 1000 >= TEXT_AT) {
        revealed = true;
        flags.current.onReveal?.();
      }
      if (!st.drag) {
        // the arc only starts to flow once the opening has finished
        if (!rm && done) {
          const goal = p ? 0 : st.target;
          st.vel += (goal - st.vel) * (1 - Math.exp(-dt * 1.3));
          st.phase += st.vel * dt;
        }
        place(now);
      }
    });

    // Drag / swipe (once the arc is open), tracked on window so a click still reaches the card.
    const onMove = (e: globalThis.PointerEvent) => {
      const d = st.drag;
      if (!d) return;
      const dx = (e.clientX - d.x) / st.k;
      if (Math.abs(dx) > 4) st.moved = true;
      st.phase = d.phase + dx * DRAG_GAIN;
      const t = performance.now();
      const dtm = Math.max(1, t - d.lastT);
      d.v = (((e.clientX - d.lastX) / st.k) * DRAG_GAIN * 1000) / dtm;
      d.lastX = e.clientX;
      d.lastT = t;
      place(t);
    };
    const onUp = () => {
      if (!st.drag) return;
      st.vel = Math.max(-70, Math.min(70, st.drag.v)); // momentum, easing back to the cruise
      st.drag = null;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      stopFrames();
      mo?.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const st = s.current;
    if (e.button !== 0 || !st.open) return;
    st.moved = false;
    st.drag = { x: e.clientX, phase: st.phase, lastX: e.clientX, lastT: e.timeStamp, v: 0 };
  };
  // A drag moves the arc; a click opens the card's preview instead of leaving the page.
  const onClickCapture = (e: MouseEvent) => {
    if (s.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      s.current.moved = false;
    }
  };
  const openPreview = (card: RingCard) => (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (!s.current.open) return;
    setPreview({ card, origin: { x: e.clientX - window.innerWidth / 2 + 380, y: e.clientY - window.innerHeight / 2 + 190 } });
  };

  return (
    <>
      <div
        ref={wrapRef}
        aria-hidden
        className={cn("hero-arc hero-ring relative h-full w-full select-none", className)}
        onPointerDown={onPointerDown}
        onClickCapture={onClickCapture}
        onPointerEnter={(e) => e.pointerType === "mouse" && (s.current.target = HOVER_SPEED)}
        onPointerLeave={() => (s.current.target = BASE_SPEED)}
      >
        <div className="hero-arc-box" style={{ top: "var(--arc-y, 50%)", height: DESIGN_H, perspective: "1250px", perspectiveOrigin: `50% ${DESIGN_H * 0.42}px` }}>
          {Array.from({ length: COUNT }, (_, i) => {
            const card = ringCards[i % ringCards.length];
            return (
              <Link
                key={i}
                href={card.href}
                tabIndex={-1}
                draggable={false}
                onClick={openPreview(card)}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className="hero-ring-card"
                style={{ left: -CARD_W / 2, top: DESIGN_H / 2 - CARD_H / 2, width: CARD_W, height: CARD_H, visibility: "hidden" }}
              >
                <Card card={card} />
                <span className="hero-ring-edge" />
              </Link>
            );
          })}
        </div>
      </div>
      {mounted &&
        createPortal(
          <AnimatePresence>{preview && <Preview key={preview.card.id} card={preview.card} origin={preview.origin} onClose={closePreview} />}</AnimatePresence>,
          document.body
        )}
    </>
  );
}
