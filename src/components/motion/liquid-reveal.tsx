"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useMotionValue } from "motion/react";
import { useMotionPreference } from "@/hooks/use-motion-preference";
import { useIsDark } from "@/hooks/use-is-dark";
import { useSoftProgress } from "@/hooks/use-soft-progress";
import { mountDrop, STRIKE_Y, type DropScene } from "@/components/motion/drop-carry";

/*
 * How a section opens out of the particle story above it, played by the scroll, forwards and back.
 * Something lands in it (King Hydrogen: the Genesis drop; Arcane Herb: the flower's petals) and the
 * section opens from that point like water spreading: a widening pool whose edge is not a perfect
 * circle but a moving, lobed shoreline (several soft blobs riding the rim), with a few ripple rings.
 *
 * The section is held at the top of the screen for `openSvh` of scrolling while it opens. With
 * `drop`, the screen of scrolling before that, in which the section arrives, is the drop's fall.
 * Skipped under reduced motion. Keyboard focus inside the section opens it at once.
 *
 * The section's own content can wait for it (useRevealOpen) and make its entrance as the water
 * clears, instead of playing it unseen while the section is still hidden.
 */

/** Tells the Genesis story that the falling copy of its drop is on screen, so it hides its own. */
const fallers = new Set<(falling: boolean) => void>();
export function onDropFalling(f: (falling: boolean) => void) {
  fallers.add(f);
  return () => void fallers.delete(f);
}

/** Whether the section around it has opened (true outside a reveal, and under reduced motion). */
const RevealContext = createContext(true);
export const useRevealOpen = () => useContext(RevealContext);
/** Whether it has finished opening: for anything heavy (a film), which would slow the opening down. */
const RevealDoneContext = createContext(true);
export const useRevealDone = () => useContext(RevealDoneContext);

const RINGS = 3;
/** Blobs riding the rim, which give the opening its liquid edge. */
const LOBES = 9;
/** Points round the opening's outline. */
const POINTS = 96;
/** When the content is told to make its entrance (share of the opening). */
const CONTENT_AT = 0.28;
/** How far the shoreline's lobes drift over a whole opening (s, as if it ran by the clock). */
const DRIFT = 2.8;

/** Swells from the point of impact, then spreads out more and more slowly. */
const easeOut = (k: number) => {
  const s = k * k * (3 - 2 * k);
  return 1 - Math.pow(1 - (0.45 * s + 0.55 * k), 2);
};
const clamp01 = (k: number) => Math.min(1, Math.max(0, k));

/**
 * @param origin  where it opens (fractions of the first screen)
 * @param ring    the ripple colour, [light page, dark page]
 * @param openSvh how much scrolling opens it
 * @param early   how much of the section's arrival the opening starts before (screens)
 * @param drop    the Genesis drop falls in as the section arrives, and splashes as it opens
 */
export function RippleReveal({
  origin,
  ring,
  openSvh,
  early = 0,
  drop = false,
  children,
}: {
  origin: { x: number; y: number };
  ring: [string, string];
  openSvh: number;
  early?: number;
  drop?: boolean;
  children: ReactNode;
}) {
  const reduce = useMotionPreference();
  const dark = useIsDark();
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const held = openSvh / 100;

  // 0 as the section's top meets the bottom of the screen, 1 once it has opened.
  const raw = useMotionValue(0);
  const soft = useSoftProgress(raw, 12);
  useEffect(() => {
    const host = outer.current;
    if (!host || reduce) return;
    const read = () => {
      const top = host.getBoundingClientRect().top;
      raw.set(clamp01((innerHeight - top) / (innerHeight * (1 + held))));
      // Links to the section land where it has opened: past whatever is left of the scrolling that opens it.
      const section = host.querySelector("section");
      if (section) section.style.scrollMarginTop = `${Math.round(-Math.max(0, innerHeight * held - Math.max(0, -top)))}px`;
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [raw, reduce, held]);

  useEffect(() => {
    const host = outer.current;
    const el = inner.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!host || !el || !canvas || !ctx || reduce) return;
    const color = dark ? ring[1] : ring[0];
    let W = 0;
    let H = 0;
    let cover: HTMLCanvasElement | null = null;
    let state: "" | "closed" | "opening" | "open" = "";
    let scene: DropScene | null = null;
    let forced = false; // opened by keyboard focus, until it is left behind
    let last = 0;
    let whole = false; // the cover is up with no opening in it yet, and needs no redrawing
    // each lobe's angle, size and wobble, fixed per mount
    const lobes = Array.from({ length: LOBES }, (_, i) => ({
      a: (i / LOBES) * Math.PI * 2 + Math.random() * 0.5,
      size: 0.16 + Math.random() * 0.12,
      speed: (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.35),
      phase: Math.random() * Math.PI * 2,
    }));

    /** The page's own surface, painted once at the section's size: it covers the section, and the
        opening is a hole in it. Clipping the section itself to a moving outline makes the browser
        redraw a mask the size of the screen every frame; this is one picture and one shape. */
    const paintCover = () => {
      const css = getComputedStyle(host).backgroundImage;
      // "radial-gradient(90% 70% at 70% 45%, rgb(…) 0%, rgb(…) 55%, …)" (--home-surface, globals.css)
      const shape = css.match(/^radial-gradient\(([\d.]+)% ([\d.]+)% at ([\d.]+)% ([\d.]+)%/);
      const stops = [...css.matchAll(/(rgba?\([^)]*\)) ([\d.]+)%/g)];
      const cover = document.createElement("canvas");
      cover.width = Math.max(1, Math.round(W));
      cover.height = Math.max(1, Math.round(H));
      const c = cover.getContext("2d");
      if (!c || !shape || !stops.length) return null;
      const [rx, ry, x, y] = shape.slice(1).map((v) => Number(v) / 100);
      // the section inside paints this surface over its own box (its track may be taller)
      const full = (host.querySelector("section") ?? host).offsetHeight;
      c.translate(x * W, y * full);
      c.scale(rx * W, ry * full);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      for (const [, color, at] of stops) g.addColorStop(Number(at) / 100, color);
      c.fillStyle = g;
      c.fillRect(-10, -10, 20, 20);
      return cover;
    };

    /** The opening's outline: a circle whose rim swells and dips (one bump per lobe), smoothing out
        as it spreads. */
    const outline = (cx: number, cy: number, r: number, k: number, time: number) => {
      const wobble = 1 - k * 0.75;
      const pts: [number, number][] = [];
      for (let i = 0; i < POINTS; i++) {
        const a = (i / POINTS) * Math.PI * 2;
        let swell = 0;
        for (const l of lobes) {
          let d = a - (l.a + l.speed * time);
          d = Math.atan2(Math.sin(d), Math.cos(d)); // shortest way round
          swell += l.size * Math.exp(-(d * d) / 0.05) * (0.8 + 0.2 * Math.sin(time * 3 + l.phase));
        }
        const ri = r * (1 + swell * wobble * 0.6);
        pts.push([cx + Math.cos(a) * ri, cy + Math.sin(a) * ri]);
      }
      return pts;
    };
    const enter = (next: typeof state) => {
      if (state === next) return;
      state = next;
      canvas.style.display = next === "opening" ? "block" : "none";
      // closed until the cover hides it instead; its 3D view holds still while it opens (render-loop.ts)
      el.style.clipPath = next === "closed" ? "circle(0 at 0 0)" : "";
      el.style.willChange = next === "opening" ? "transform" : ""; // its own layer under the cover
      host.toggleAttribute("data-opening", next === "opening");
      if (next === "closed") {
        setOpen(false);
        setDone(false);
      } else if (next === "open") {
        setOpen(true);
        setDone(true);
      }
    };

    const measure = () => {
      if (W === el.offsetWidth && H === innerHeight && cover) return;
      whole = false;
      W = el.offsetWidth;
      H = innerHeight; // the opening happens on the first screen
      canvas.width = Math.round(W); // one pixel per px: soft rings gain nothing from more
      canvas.height = Math.round(H);
      canvas.style.height = `${H}px`;
      cover = paintCover();
    };

    const setFalling = (on: boolean) => {
      if (on === !!scene) return;
      if (on) scene = mountDrop({ storyHeight: Math.max(560, innerHeight), dark, small: innerWidth < 768 });
      else {
        scene?.dispose();
        scene = null;
      }
      fallers.forEach((f) => f(!!scene));
    };

    const draw = (progress: number) => {
      const a = progress * (1 + held); // in screens: 1 = the section has arrived
      if (a <= 0 && last > 0) forced = false;
      last = a;
      const k = forced ? 1 : clamp01((a - (1 - early)) / (early + held));
      if (drop) {
        setFalling(a > 0 && k < 1);
        if (a < 1) scene?.fall(Math.max(0, a));
        else scene?.impact(k);
      }
      if (a <= 0 && !forced) return enter("closed");
      if (k >= 1) return enter("open");
      measure();
      enter("opening");
      if (k === 0 && whole) return;
      whole = k === 0 && !!cover;
      if (k >= CONTENT_AT) setOpen(true); // the content makes its entrance as the water clears
      const cx = origin.x * W;
      const cy = origin.y * H;
      // far enough to clear the furthest corner of the screen
      const reach = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 60;
      const edge = k > 0 ? outline(cx, cy, reach * easeOut(k), k, k * DRIFT) : [];
      ctx.clearRect(0, 0, W, H);
      if (cover) {
        ctx.drawImage(cover, 0, 0, W, H);
        if (edge.length) {
          ctx.globalCompositeOperation = "destination-out";
          ctx.beginPath();
          for (const [x, y] of edge) ctx.lineTo(x, y);
          ctx.fill();
          ctx.globalCompositeOperation = "source-over";
        }
      } else el.style.clipPath = edge.length ? `polygon(${edge.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})` : "circle(0 at 0 0)";
      ctx.strokeStyle = color;
      for (let i = 0; i < RINGS; i++) {
        // each ring trails the last, thinner and fainter, and all of them fade out as they spread
        const ri = reach * easeOut(Math.max(0, k - i * 0.08)) * (1 - i * 0.05);
        if (ri <= 1) continue;
        ctx.globalAlpha = (1 - k) * (0.5 - i * 0.13);
        ctx.lineWidth = 2.2 - i * 0.6;
        ctx.beginPath();
        ctx.arc(cx, cy, ri, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    draw(soft.get());
    const off = soft.on("change", draw);
    // A keyboard user can use the section immediately.
    const focus = () => {
      if (state === "open") return;
      forced = true;
      draw(soft.get());
    };
    const resize = () => {
      cover = null;
      setFalling(false);
      draw(soft.get());
    };
    host.addEventListener("focusin", focus);
    window.addEventListener("resize", resize);
    return () => {
      off();
      host.removeEventListener("focusin", focus);
      window.removeEventListener("resize", resize);
      setFalling(false);
      host.removeAttribute("data-opening");
      el.style.clipPath = "";
      el.style.willChange = "";
    };
  }, [reduce, dark, ring, origin, held, early, drop, soft]);

  if (reduce) return <>{children}</>;
  return (
    <div ref={outer} data-reveal="" className="relative" style={{ background: "var(--home-surface)" }}>
      {/* held at the top of the screen for the spacer's worth of scrolling, then it scrolls on as usual */}
      <div className="sticky top-0">
        <div ref={inner} className="relative">
          <RevealContext.Provider value={open}>
            <RevealDoneContext.Provider value={done}>{children}</RevealDoneContext.Provider>
          </RevealContext.Provider>
        </div>
        <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-[35] hidden w-full" />
      </div>
      <div aria-hidden="true" style={{ height: `${openSvh}svh` }} />
    </div>
  );
}

/** King Hydrogen: opens from where the Genesis drop strikes. */
const WATER_RING: [string, string] = ["#3d93ec", "#9fd0ff"];
const DROP_LANDS = { x: 0.5, y: STRIKE_Y };
export function DropReveal({ children }: { children: ReactNode }) {
  return (
    <RippleReveal ring={WATER_RING} origin={DROP_LANDS} openSvh={100} drop>
      {children}
    </RippleReveal>
  );
}

/** Arcane Herb: opens from the top centre, where the flower's petals drop in. */
const TEA_RING: [string, string] = ["#b8833a", "#e0b778"];
const SEEDS_LAND = { x: 0.5, y: 0.12 };
export function SeedReveal({ children }: { children: ReactNode }) {
  return (
    <RippleReveal ring={TEA_RING} origin={SEEDS_LAND} openSvh={80} early={0.5}>
      {children}
    </RippleReveal>
  );
}
