"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useMotionPreference } from "@/hooks/use-motion-preference";
import { useIsDark } from "@/hooks/use-is-dark";

/*
 * How a section opens out of the particle story above it: something lands in it (King Hydrogen:
 * the Genesis drop; Arcane Herb: the Infusion seeds) and the section opens from that point like
 * water spreading: a widening pool whose edge is not a perfect circle but a moving, lobed
 * shoreline (several soft blobs riding the rim), with a few ripple rings running ahead of it.
 * ~1.5 s. It plays each time the section comes into view, leaves no mask or canvas behind, and is
 * skipped under reduced motion. Keyboard focus inside the section finishes it at once.
 *
 * The section's own content can wait for it (useRevealOpen) and make its entrance as the water
 * clears, instead of playing it unseen while the section is still hidden.
 */

/**
 * The particle drop that forms at the end of the Genesis story is carried down into King Hydrogen
 * (particle-bridge.tsx). While it is on its way the section waits for it, and when it strikes the
 * section opens from that point. If the visitor cuts the fall short, the section opens anyway.
 */
type Land = (x?: number, y?: number) => void;
const landers = new Set<Land>();
export const dropBus = {
  /** A drop is falling: the King Hydrogen reveal holds until it lands. */
  incoming: false,
  /** The drop has landed at (x, y), in viewport px. */
  land(x: number, y: number) {
    dropBus.incoming = false;
    landers.forEach((f) => f(x, y));
  },
  /** The fall was cut short: open from the default point. */
  cancel() {
    dropBus.incoming = false;
    landers.forEach((f) => f());
  },
  on(f: Land) {
    landers.add(f);
    return () => void landers.delete(f);
  },
};

/** Whether the section around it has opened (true outside a reveal, and under reduced motion). */
const RevealContext = createContext(true);
export const useRevealOpen = () => useContext(RevealContext);

const DURATION = 1500; // ms for the opening to reach the far corners
const RINGS = 3;
/** Blobs riding the rim, which give the opening its liquid edge. */
const LOBES = 9;
/** When the content is told to make its entrance (share of the opening). */
const CONTENT_AT = 0.28;

const easeOut = (k: number) => 1 - Math.pow(1 - k, 3.4);

/**
 * @param origin where it opens when nothing is handed over (fractions of the first screen)
 * @param ring   the ripple colour, [light page, dark page]
 * @param waitForDrop hold for a drop on the dropBus, and open from where it lands
 */
export function RippleReveal({
  origin = { x: 0.5, y: 0.38 },
  ring,
  waitForDrop = false,
  children,
}: {
  origin?: { x: number; y: number };
  ring: [string, string];
  waitForDrop?: boolean;
  children: ReactNode;
}) {
  const reduce = useMotionPreference();
  const dark = useIsDark();
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const host = outer.current;
    const el = inner.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!host || !el || !canvas || !ctx || reduce) return;
    const color = dark ? ring[1] : ring[0];
    let raf = 0;
    let state: "hidden" | "waiting" | "playing" | "done" = "hidden";
    let W = 0;
    let H = 0;
    // each lobe's angle, size and wobble, fixed per mount
    const lobes = Array.from({ length: LOBES }, (_, i) => ({
      a: (i / LOBES) * Math.PI * 2 + Math.random() * 0.5,
      size: 0.16 + Math.random() * 0.12,
      speed: (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.35),
      phase: Math.random() * Math.PI * 2,
    }));

    const setMask = (cx: number, cy: number, r: number, k: number, time: number) => {
      // the pool, with a soft edge, a little wider on small screens so it never reads as a wipe
      const soft = Math.max(30, r * 0.14);
      const layers = [`radial-gradient(circle at ${cx}px ${cy}px, #000 ${Math.max(0, r - soft)}px, transparent ${r}px)`];
      // the lobes along its rim: strongest early, smoothing out as the pool spreads
      const lobe = 1 - k * 0.75;
      if (r > 4 && lobe > 0.05) {
        for (const l of lobes) {
          const a = l.a + l.speed * time;
          const lr = r * l.size * lobe * (0.8 + 0.2 * Math.sin(time * 3 + l.phase));
          const d = r * 0.92;
          const x = cx + Math.cos(a) * d;
          const y = cy + Math.sin(a) * d;
          layers.push(`radial-gradient(circle at ${x.toFixed(1)}px ${y.toFixed(1)}px, #000 ${(lr * 0.45).toFixed(1)}px, transparent ${lr.toFixed(1)}px)`);
        }
      }
      const m = layers.join(", ");
      el.style.maskImage = m;
      el.style.webkitMaskImage = m;
    };
    const clearMask = () => {
      el.style.maskImage = "";
      el.style.webkitMaskImage = "";
    };
    const finish = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      state = "done";
      clearMask();
      canvas.style.display = "none";
      setOpen(true);
    };
    const hide = (first = false) => {
      cancelAnimationFrame(raf);
      raf = 0;
      state = "hidden";
      el.style.maskImage = "radial-gradient(circle at 0 0, #000 0, transparent 0)";
      el.style.webkitMaskImage = el.style.maskImage;
      canvas.style.display = "none";
      if (!first) setOpen(false); // (it starts closed)
    };

    /** Opens from (x, y) in viewport px, or from `origin` when nothing was handed over. */
    const play = (x?: number, y?: number) => {
      state = "playing";
      const r = el.getBoundingClientRect();
      W = el.offsetWidth;
      H = Math.min(el.offsetHeight, innerHeight); // the opening happens on the first screen
      const cx = x === undefined ? origin.x * W : Math.min(W * 0.9, Math.max(W * 0.1, x - r.left));
      const cy = y === undefined ? origin.y * H : Math.min(H * 0.85, Math.max(H * 0.1, y - r.top));
      // far enough to clear the section's furthest corner on the first screen
      const reach = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 60;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.height = `${H}px`;
      canvas.style.display = "block";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const t0 = performance.now();
      let told = false;
      const frame = (now: number) => {
        const k = Math.min(1, (now - t0) / DURATION);
        const time = (now - t0) / 1000;
        const radius = reach * easeOut(k);
        setMask(cx, cy, radius, k, time);
        if (!told && k >= CONTENT_AT) {
          told = true;
          setOpen(true); // the content makes its entrance as the water clears
        }
        ctx.clearRect(0, 0, W, H);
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
        if (k >= 1) return finish();
        raf = requestAnimationFrame(frame);
      };
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    };

    hide(true);
    const off = waitForDrop
      ? dropBus.on((x, y) => {
          if (state === "hidden" || state === "waiting") play(x, y);
        })
      : () => {};
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && state === "hidden") state = "waiting";
        // with no drop on its way, it opens as soon as a fair part of the section is in view
        if (e.intersectionRatio >= 0.2 && state === "waiting" && !(waitForDrop && dropBus.incoming)) play();
        else if (!e.isIntersecting && state !== "hidden") hide();
      },
      { threshold: [0, 0.2] }
    );
    io.observe(host);
    // A keyboard user can use the section immediately.
    host.addEventListener("focusin", finish);
    return () => {
      io.disconnect();
      off();
      host.removeEventListener("focusin", finish);
      cancelAnimationFrame(raf);
      clearMask();
    };
  }, [reduce, dark, ring, origin.x, origin.y, waitForDrop]);

  if (reduce) return <>{children}</>;
  return (
    <div ref={outer} className="relative" style={{ background: "var(--home-surface)" }}>
      <div ref={inner} className="relative">
        <RevealContext.Provider value={open}>{children}</RevealContext.Provider>
      </div>
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-[35] hidden w-full" />
    </div>
  );
}

/** King Hydrogen: opens from where the Genesis drop lands. */
const WATER_RING: [string, string] = ["#3d93ec", "#9fd0ff"];
export function DropReveal({ children }: { children: ReactNode }) {
  return (
    <RippleReveal ring={WATER_RING} waitForDrop>
      {children}
    </RippleReveal>
  );
}

/** Arcane Herb: opens from the top centre, where the Infusion seeds drop in. */
const TEA_RING: [string, string] = ["#b8833a", "#e0b778"];
const SEEDS_LAND = { x: 0.5, y: 0.12 };
export function SeedReveal({ children }: { children: ReactNode }) {
  return (
    <RippleReveal ring={TEA_RING} origin={SEEDS_LAND}>
      {children}
    </RippleReveal>
  );
}
