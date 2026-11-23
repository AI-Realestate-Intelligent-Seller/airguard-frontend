"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { Section } from "@/components/layout/section";
import { useMotionPreference as useReducedMotion } from "@/hooks/use-motion-preference";
import { BOOK_STORE_URL, storeBooks } from "@/data/book-store";
import { EASE } from "@/lib/motion";
import { glideTo, whenGlideEnds } from "@/lib/glide";
import { BookCarousel } from "@/components/sections/book-carousel";

/*
 * The Book Store, after Arcane Herbs (the wellness pair), before Get in touch. Two parts:
 *  1. The Throne and Liberty, played by the scroll. Not a video player: the film's frames are drawn
 *     edge to edge as part of the section while it holds the screen. Scrolling moves it forward,
 *     scrolling back rewinds, and when the scroll stops it eases to rest (neighbouring frames are
 *     blended, so it never stutters). The book rises from its pedestal through a splash of water,
 *     then settles beside "Water is power. But not the kind you think." Light film in light mode, dark film in dark mode; upright screens (phones) get the
 *     portrait cut of each.
 *  2. The shelf: every title in the store with its price, each linking to its store page.
 */
/** Share of the pinned scroll that plays the film; the rest holds its last frame. */
const PLAY = 0.82;
const FRAMES = 240;
/** Two cuts of the film: landscape (1280×720) for wide screens, portrait (720×1280) for upright ones. */
const frameUrl = (theme: "light" | "dark", portrait: boolean, i: number) =>
  `/frames/the-throne-and-liberty/${theme}${portrait ? "-portrait" : ""}/${String(i + 1).padStart(3, "0")}.webp`;
/**
 * The films' own backdrop at their edges, so the section and the film meet without a seam. The
 * frames are graded to the home page's colours (media-source/recolor-film.py): the original warm
 * beige backdrop is now the page's cool blue-white, and the grey wall of the dark cut its navy.
 */
const EDGE = { light: "#dce0e6", dark: "#111c31" };
/** The portrait cut's top edge (shows behind the site bar on upright screens). */
const EDGE_TOP = { light: "#cfd2d8", dark: "#0e192b" };
/** The film's edges fade into the page surface, so it reads as part of the page, not a box on it. */
const FEATHER =
  "linear-gradient(to right, transparent, #000 6%, #000 94%, transparent), linear-gradient(to bottom, transparent, #000 7%, #000 93%, transparent)";
/** Upright screens (phones, tablets held upright) get the portrait cut. */
const PORTRAIT_QUERY = "(max-aspect-ratio: 4/5)";


function useMedia(query: string) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const read = () => setMatches(mq.matches);
    read();
    mq.addEventListener("change", read);
    return () => mq.removeEventListener("change", read);
  }, [query]);
  return matches;
}

/** Follows the site's light / dark switch (the `dark` class on <html>). */
function useSiteDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setDark(root.classList.contains("dark"));
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  return dark;
}


/**
 * Draws the film's frame for the scroll position onto a canvas that fills the pinned frame edge to
 * edge on every screen (no margins). Where the screen is narrower than the film, the view follows
 * the subject: centred on the rising book, settling on it in the final shot, then, during the hold
 * (`hold` 0 → 1), panning across to the film's words. The picture's box is published as CSS
 * variables (--fx, --fy, --fw, --fh) for anything placed over the film.
 */
function ScrollFilm({
  progress,
  hold,
  theme,
  portrait,
  still,
}: {
  progress: MotionValue<number>;
  hold: MotionValue<number>;
  theme: "light" | "dark";
  portrait: boolean;
  still: boolean;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!frame || !canvas || !ctx) return;
    const images: (HTMLImageElement | null)[] = new Array(FRAMES).fill(null);
    let cancelled = false;
    let started = false;

    // Load coarse-to-fine (every 16th frame, then every 8th…), a few at a time, so the whole film
    // is scrubbable early and fills in detail as it arrives. The last frame comes first: it's the rest pose.
    const order: number[] = [FRAMES - 1];
    for (const step of [16, 8, 4, 2, 1]) for (let i = 0; i < FRAMES; i += step) if (!order.includes(i)) order.push(i);
    const load = () => {
      if (started) return;
      started = true;
      let next = 0;
      const pump = () => {
        if (cancelled || next >= order.length) return;
        const i = order[next++];
        const img = new window.Image();
        img.decoding = "async";
        img.src = frameUrl(theme, portrait, i);
        img
          .decode()
          .then(() => {
            if (cancelled) return;
            images[i] = img;
            dirty = true;
          })
          .catch(() => {})
          .finally(pump);
      };
      for (let k = 0; k < 6; k++) pump();
    };
    const nearest = (i: number, dir: 1 | -1) => {
      for (let d = 0; d < FRAMES; d++) {
        const j = i + d * dir;
        if (j < 0 || j >= FRAMES) break;
        if (images[j]) return images[j];
      }
      return null;
    };

    // Ease toward the frame the scroll asks for: quick while scrolling, a soft glide to rest after.
    let shown = still ? FRAMES - 1 : progress.get() * (FRAMES - 1);
    let shownHold = still ? 1 : hold.get();
    let dirty = true;

    // Size the canvas to the frame.
    let W = 0, H = 0, dpr = 1;
    const box = { x: 0, y: 0, w: 0, h: 0 };
    /** Where to look across the film (0 = left edge, 1 = right), for a frame and the hold. */
    const focusX = (pos: number, h: number) => {
      const settle = Math.min(1, Math.max(0, (pos - 130) / 90)); // the book moves left into its final place
      const book = 0.5 + (0.335 - 0.5) * settle * settle * (3 - 2 * settle);
      const pan = h * h * (3 - 2 * h);
      return book + (0.7 - book) * pan; // then across to the words
    };
    const place = (pos: number, h: number) => {
      if (portrait) {
        // Portrait cut: fill the framed panel (it already sits below the site bar), on its bottom edge.
        const s = Math.max(W / 720, H / 1280);
        box.w = 720 * s; box.h = 1280 * s;
        box.x = (W - box.w) / 2;
        box.y = H - box.h;
        return;
      }
      // cover: the film always fills the frame
      const s = Math.max(W / 1280, H / 720);
      box.w = 1280 * s; box.h = 720 * s;
      box.y = (H - box.h) / 2;
      // Wide screens see nearly the whole film: keep it centred. Narrower ones follow the subject.
      const want = W / box.w > 0.72 ? (W - box.w) / 2 : W / 2 - focusX(pos, h) * box.w;
      box.x = Math.min(0, Math.max(W - box.w, want));
    };
    const publish = () => {
      frame.style.setProperty("--fx", `${box.x}px`);
      frame.style.setProperty("--fy", `${box.y}px`);
      frame.style.setProperty("--fw", `${box.w}px`);
      frame.style.setProperty("--fh", `${box.h}px`);
    };
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = frame.clientWidth;
      H = frame.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      place(shown, still ? 1 : hold.get());
      publish();
      dirty = true;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(frame);
    resize();

    const draw = (pos: number) => {
      const i0 = Math.max(0, Math.min(FRAMES - 1, Math.floor(pos)));
      const frac = pos - i0;
      const a = nearest(i0, -1) || nearest(i0, 1);
      if (!a) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = portrait ? EDGE_TOP[theme] : EDGE[theme];
      ctx.fillRect(0, 0, W, H);
      const paint = (img: HTMLImageElement) => {
        ctx.drawImage(img, box.x, box.y, box.w, box.h);
        // Portrait cut sits below the site bar: carry its top edge up to the top of the screen, so
        // the film runs on from the section above with no band between them.
        if (box.y > 0.5) ctx.drawImage(img, 0, 0, img.naturalWidth, 18, box.x, 0, box.w, box.y + 1);
      };
      paint(a);
      // Blend toward the next frame for motion between frames.
      const b = frac > 0.02 && i0 + 1 < FRAMES ? images[i0 + 1] : null;
      if (b && b !== a) {
        ctx.globalAlpha = frac;
        paint(b);
        ctx.globalAlpha = 1;
      }
    };

    let raf = 0;
    let last = performance.now();
    let visible = false;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!visible) return;
      const goal = still ? FRAMES - 1 : progress.get() * (FRAMES - 1);
      const goalHold = still ? 1 : hold.get();
      const k = 1 - Math.exp(-dt / 0.28); // time constant ~0.28 s: follows the scroll, settles gently when it stops
      if (Math.abs(goal - shown) > 0.001 || Math.abs(goalHold - shownHold) > 0.0005) {
        shown += (goal - shown) * k;
        shownHold += (goalHold - shownHold) * k;
        if (Math.abs(goal - shown) < 0.004) shown = goal;
        if (Math.abs(goalHold - shownHold) < 0.001) shownHold = goalHold;
        dirty = true;
      }
      if (dirty) {
        dirty = false;
        place(shown, shownHold);
        publish();
        draw(shown);
      }
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) load();
        visible = e.isIntersecting;
        if (visible) dirty = true;
      },
      { rootMargin: "150% 0px" }
    );
    io.observe(frame);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, [progress, hold, theme, portrait, still]);

  return (
    // The film sits on the page surface with feathered edges (no frame, ring or shadow), graded to
    // the page's own colours, so the page keeps one theme from top to bottom.
    <div
      ref={frameRef}
      className="absolute inset-x-3 bottom-3 top-[80px] overflow-hidden rounded-[24px] md:inset-x-6 md:bottom-6 md:top-[92px] md:rounded-[32px]"
      style={{ maskImage: FEATHER, WebkitMaskImage: FEATHER, maskComposite: "intersect", WebkitMaskComposite: "source-in" }}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />
    </div>
  );
}

export function BookStore() {
  const reduceMotion = useReducedMotion();
  const dark = useSiteDark();
  const theme = dark ? "dark" : "light";
  const portrait = useMedia(PORTRAIT_QUERY);

  const trackRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ["start start", "end end"] });
  const progress = useTransform(scrollYProgress, [0, PLAY], [0, 1], { clamp: true });
  const hold = useTransform(scrollYProgress, [PLAY, 0.97], [0, 1], { clamp: true });

  // The film plays itself: once the section reaches the top of the screen (by scrolling, or as the
  // Wellness → Knowledge curtain hands over), the page glides through the pinned film and on to
  // the shelf. Scrolling up cancels it; scrolling down rides along. Arms again above the section.
  const startRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const start = startRef.current;
    const track = trackRef.current;
    if (!start || !track || reduceMotion) return;
    let armed = true;
    let lastY = window.scrollY;
    let goingDown = true;
    let stop: (() => void) | null = null;
    let cancelWait = () => {};
    const onScroll = () => {
      const y = window.scrollY;
      if (y !== lastY) goingDown = y > lastY;
      lastY = y;
      // back above the film: ready to play again
      if (!stop && track.getBoundingClientRect().top > window.innerHeight * 0.5) armed = true;
    };
    const play = () => {
      if (!armed || stop) return;
      const r = track.getBoundingClientRect();
      // only from the start of the film, not when coming back up from the shelf
      if (r.top < -window.innerHeight * 0.3 || r.top > window.innerHeight * 0.25) return;
      armed = false;
      const end = () => {
        const t = track.getBoundingClientRect();
        return window.scrollY + t.bottom - window.innerHeight * 0.55; // the film's end, with the shelf rising into view
      };
      const left = Math.max(0.2, 1 - Math.max(0, -r.top) / track.offsetHeight);
      stop = glideTo(end, 9500 * left, () => (stop = null), (k) => (k < 0.08 ? 6.25 * k * k : k > 0.92 ? 1 - 6.25 * (1 - k) * (1 - k) : 0.04 + (k - 0.08) * 1.0952));
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || !goingDown) return;
        cancelWait();
        cancelWait = whenGlideEnds(() => requestAnimationFrame(play)); // after the curtain's own glide
      },
      // the film's top edge has reached the top part of the screen
      { rootMargin: "0px 0px -80% 0px" }
    );
    io.observe(start);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      cancelWait();
      stop?.();
      window.removeEventListener("scroll", onScroll);
    };
  }, [reduceMotion]);

  const rise = (delay = 0) =>
    reduceMotion
      ? { initial: { opacity: 0 }, whileInView: { opacity: 1 }, transition: { duration: 0.4, delay } }
      : {
          initial: { opacity: 0, y: 28 },
          whileInView: { opacity: 1, y: 0 },
          transition: { duration: 0.8, delay, ease: EASE },
        };

  return (
    <Section
      id="book-store"
      theme="light"
      aria-labelledby="book-store-title"
      // overflow-x-clip: the phone shelf scrolls sideways inside itself, never the page
      className="relative z-30 overflow-x-clip [background:var(--home-surface)] p-0 md:p-0 lg:p-0"
    >
      {/* ── 1. The film, played by the scroll (reduced motion: its final frame, still) ── */}
      <div ref={trackRef} className={reduceMotion ? "relative h-[100svh]" : "relative h-[360svh]"}>
        {/* where the film's self-play starts: its top edge reaching the top of the screen */}
        <div ref={startRef} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px" />
        <div className="sticky top-0 h-[100svh] overflow-hidden">
          <ScrollFilm progress={progress} hold={hold} theme={theme} portrait={portrait} still={reduceMotion} />

          {/* The film's words, for screen readers (the film carries them on screen) */}
          <div className="sr-only">
            <p>The Throne and Liberty: Water Is Not What You Believe.</p>
            <p>Water is power. But not the kind you think. This book reveals the ancient and modern control systems hiding in plain sight.</p>
          </div>

          {!reduceMotion && (
            <div className="pointer-events-none absolute inset-x-[30%] bottom-7 h-px bg-navy/15 md:bottom-10 dark:bg-white/15">
              <motion.div style={{ scaleX: progress }} className="h-full origin-left bg-navy/50 dark:bg-white/60" />
            </div>
          )}

        </div>
      </div>

      {/* ── 2. The shelf ── */}
      <div className="relative mx-auto max-w-[1400px] px-5 pb-20 pt-16 md:px-10 md:pb-28 md:pt-24">
        <motion.div {...rise(0)} viewport={{ once: true, amount: 0.5 }} className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-xl">
            <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.3em] text-brand-600 dark:text-[#8fb0ff]">
              Orrington Publishing
              <span aria-hidden="true" className="h-px w-12 bg-current opacity-60" />
            </p>
            <h2 id="book-store-title" className="mt-4 text-4xl font-medium leading-[1.05] tracking-tight text-navy md:text-5xl dark:text-white">
              Orrington Publishing <span className="font-bold">Book Store</span>
            </h2>
            <p className="mt-4 text-base leading-[1.75] text-navy/70 dark:text-white/65">
              Books and audiobooks on water, health and living well, in English, Spanish and Chinese.
            </p>
          </div>
          <a
            href={BOOK_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 rounded-full border border-navy/15 px-5 py-2.5 text-sm font-medium text-navy transition-colors hover:border-navy hover:bg-navy hover:text-white dark:border-white/20 dark:text-white dark:hover:border-white dark:hover:bg-white dark:hover:text-navy"
          >
            Browse the Orrington Publishing catalog
            <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
          </a>
        </motion.div>

        <BookCarousel books={storeBooks} />
      </div>
    </Section>
  );
}

