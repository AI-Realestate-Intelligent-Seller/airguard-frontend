/*
 * The Genesis drop's trip into King Hydrogen, drawn for any point of it, so the scroll can play it
 * forwards and back (liquid-reveal.tsx). As the story lets go, its particle drop (WebGL, inside the
 * story section) is swapped for this copy: the same teardrop of dots, the same two colours, size and
 * place, on a 2D canvas pinned over the whole screen.
 *
 *   fall(v)    the page moves on underneath while the drop falls into the next section. The dots
 *              condense into a lit glass drop that narrows and stretches as it goes, with a faint trail.
 *   impact(k)  it strikes the surface: a soft flash of light, a crown of droplets thrown up that arc
 *              and fall back, the drop's own dots spraying out, and ripples spreading flat across the
 *              surface (ellipses, seen at an angle).
 *
 * Using a fresh overlay rather than moving the WebGL canvas keeps it clear of the clipped and
 * transformed wrappers the story section sits in.
 */

/** The drop's colours (chapter 3 of the genesis palette in particle-story.ts) and its group split. */
const COLORS = { light: ["#3d93ec", "#1f66cf"], dark: ["#bfe6ff", "#6fc3ff"] } as const;
const SPLIT = 0.34;
/** World units per screen height in the story (2 · tan(22.5°) · camera z of 12). */
const WORLD_H = 2 * Math.tan((22.5 * Math.PI) / 180) * 12;

const IMPACT = 1400; // ms the splash spans, from first touch to still water
const TRAIL = 10; // points along the trail
/** Where the drop strikes, as a share of the screen height (the section opens from there). */
export const STRIKE_Y = 0.42;

type Dot = { x: number; y: number; z: number; a: boolean; s: number; vx: number; vy: number };
type Droplet = { a: number; v: number; r: number; delay: number };

/** Dots of the teardrop, in world units around its centre (the shape of f3 in particle-story.ts). */
function teardrop(n: number): Dot[] {
  const dots: Dot[] = [];
  for (let i = 0; i < n; i++) {
    const u = Math.random() * Math.PI * 2;
    const v = Math.acos(2 * Math.random() - 1);
    let x = Math.sin(v) * Math.cos(u);
    let y = Math.cos(v);
    let z = Math.sin(v) * Math.sin(u);
    const r = 1.25 * (0.82 + 0.18 * Math.pow(Math.random(), 0.3));
    if (y > 0) {
      y *= 1.75;
      x *= 1 - y / 2.2;
      z *= 1 - y / 2.2;
    }
    x *= r;
    y *= r;
    z *= r;
    // spray velocity: mostly sideways and up, as water leaves a surface
    const side = Math.random() < 0.5 ? -1 : 1;
    const sp = 0.6 + Math.random() * 1.2;
    dots.push({ x, y, z, a: Math.random() < SPLIT, s: 0.55 + Math.random(), vx: side * sp * (0.6 + Math.random() * 0.8), vy: sp * (0.2 + Math.random() * 0.9) });
  }
  return dots;
}

/** The crown: droplets thrown up in a fan from the point of impact. */
function crown(n: number): Droplet[] {
  return Array.from({ length: n }, (_, i) => {
    const spread = (i / (n - 1)) * 2 - 1; // -1 (left) … 1 (right)
    return {
      a: -Math.PI / 2 + spread * 1.15 + (Math.random() - 0.5) * 0.18, // up, fanned out
      v: 0.75 + Math.random() * 0.55 - Math.abs(spread) * 0.25, // the middle ones go highest
      r: 0.05 + Math.random() * 0.07,
      delay: Math.abs(spread) * 0.06 + Math.random() * 0.04,
    };
  });
}

/** The glass teardrop at the origin, `r` its body radius. */
function glassDrop(ctx: CanvasRenderingContext2D, r: number, dark: boolean, alpha: number) {
  ctx.globalAlpha = alpha;
  const glass = ctx.createLinearGradient(-r, -r, r, r);
  glass.addColorStop(0, dark ? "#dbefff" : "#f6fcff");
  glass.addColorStop(0.35, dark ? "#648fab" : "#aacbdb");
  glass.addColorStop(0.72, dark ? "#214d68" : "#6194ae");
  glass.addColorStop(1, "#e3f4fa");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.85);
  ctx.bezierCurveTo(r * 0.25, -r * 0.55, r, -r * 0.15, r * 0.88, r * 0.55);
  ctx.bezierCurveTo(r * 0.75, r * 1.55, -r * 0.75, r * 1.55, -r * 0.88, r * 0.55);
  ctx.bezierCurveTo(-r, -r * 0.15, -r * 0.25, -r * 0.55, 0, -r * 1.85);
  ctx.fill();
  ctx.strokeStyle = "#e8f7ffbb";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-r * 0.34, r * 0.05, r * 0.12, r * 0.4, 0.25, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffffaa";
  ctx.fill();
}

export type DropScene = { fall: (v: number) => void; impact: (k: number) => void; dispose: () => void };

/** @param storyHeight the story canvas's height in px (sets the drop's size and where it starts) */
export function mountDrop({ storyHeight, dark, small }: { storyHeight: number; dark: boolean; small: boolean }): DropScene | null {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100vw", height: "100svh", zIndex: "75", pointerEvents: "none" });
  document.body.appendChild(canvas);
  const dpr = 1; // soft shapes in motion: more pixels only cost frames
  const W = innerWidth;
  const H = innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const unit = storyHeight / WORLD_H; // px per world unit
  const dots = teardrop(small ? 900 : 1600);
  const drops = crown(small ? 18 : 28);
  const [cA, cB] = dark ? COLORS.dark : COLORS.light;
  const water = dark ? "#9fd0ff" : "#3d93ec";
  const dotPx = Math.max(2, unit * 0.055);
  // Each colour's dot, drawn once and stamped: 1,600 separate paths a frame would be slow.
  const stamp = (color: string) => {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const g = c.getContext("2d")!;
    g.fillStyle = color;
    g.arc(16, 16, 15, 0, Math.PI * 2);
    g.fill();
    return c;
  };
  const dotA = stamp(cA);
  const dotB = stamp(cB);
  const x = W / 2;
  const fromY = storyHeight / 2;
  const toY = H * STRIKE_Y;
  /** The drop at a point of the fall: it gathers speed, and narrows and stretches near the surface. */
  const at = (v: number) => {
    const g = v * v * v;
    const shrink = 1 - 0.55 * g;
    return { y: fromY + (toY - fromY) * g, shrink, stretch: Math.pow(v, 1.6) };
  };

  /** Falling: dots condensing into the glass drop, with its trail. */
  const drawFall = (cx: number, cy: number, sx: number, sy: number, v: number, trail: { x: number; y: number }[]) => {
    ctx.clearRect(0, 0, W, H);
    const material = Math.min(1, v / 0.5);
    // the trail: a fading, tapering streak along the last few positions
    if (trail.length > 1) {
      ctx.save();
      ctx.lineCap = "round";
      for (let i = 1; i < trail.length; i++) {
        const k = i / trail.length;
        ctx.globalAlpha = k * 0.35 * material;
        ctx.strokeStyle = water;
        ctx.lineWidth = unit * 0.5 * k * sx;
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
      }
      ctx.restore();
    }
    // the story's dots, giving way to the glass drop
    if (material < 1) {
      if (dark) ctx.globalCompositeOperation = "lighter";
      // fewer of them as they fade: each is a draw of its own
      const left = Math.ceil(dots.length * (1 - 0.75 * material));
      for (let i = 0; i < left; i++) {
        const d = dots[i];
        const depth = 1 + d.z * 0.06;
        ctx.globalAlpha = (0.55 + 0.35 * d.s) * (1 - material);
        const r = dotPx * d.s * 0.5;
        ctx.drawImage(d.a ? dotA : dotB, cx + d.x * unit * sx * depth - r, cy - d.y * unit * sy * depth - r, r * 2, r * 2);
      }
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    glassDrop(ctx, unit * 0.95, dark, material * 0.94);
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  /** Impact, `k` 0 → 1: flash, crown, spray and ripples. */
  const drawImpact = (cx: number, cy: number, k: number) => {
    ctx.clearRect(0, 0, W, H);
    const ms = k * IMPACT;
    // a soft flash of light where it strikes
    const flash = Math.max(0, 1 - ms / 320);
    if (flash > 0) {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, unit * 3.2);
      g.addColorStop(0, dark ? `rgba(200,230,255,${0.55 * flash})` : `rgba(255,255,255,${0.9 * flash})`);
      g.addColorStop(0.4, dark ? `rgba(120,180,255,${0.22 * flash})` : `rgba(160,205,240,${0.35 * flash})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(cx - unit * 3.2, cy - unit * 3.2, unit * 6.4, unit * 6.4);
    }
    // ripples spreading flat across the surface, one after another
    ctx.save();
    ctx.strokeStyle = water;
    for (let i = 0; i < 4; i++) {
      const ki = Math.max(0, k - i * 0.1);
      if (ki <= 0) continue;
      const e = 1 - Math.pow(1 - ki, 2.4);
      const rx = unit * (0.4 + e * (5.5 + i * 0.6));
      ctx.globalAlpha = Math.pow(1 - ki, 1.6) * (0.6 - i * 0.12);
      ctx.lineWidth = Math.max(0.75, 2.4 - i * 0.5);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, rx * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    // the drop's dots spray out low across the surface and fade
    const e = 1 - Math.pow(1 - Math.min(1, k * 1.6), 3);
    const sprayFade = Math.pow(Math.max(0, 1 - k * 1.4), 1.3);
    if (sprayFade > 0) {
      if (dark) ctx.globalCompositeOperation = "lighter";
      const left = Math.ceil(dots.length * (0.12 + 0.28 * sprayFade));
      for (let i = 0; i < left; i++) {
        const d = dots[i];
        const x = cx + d.x * unit * 0.35 * (1 - e) + d.vx * e * unit * 2.6;
        const y = cy - d.y * unit * 0.2 * (1 - e) - d.vy * e * unit * 1.1 + e * e * unit * 0.6;
        ctx.globalAlpha = (0.5 + 0.35 * d.s) * sprayFade;
        const r = dotPx * d.s * 0.45;
        ctx.drawImage(d.a ? dotA : dotB, x - r, y - r, r * 2, r * 2);
      }
      ctx.globalCompositeOperation = "source-over";
    }
    // the crown: droplets thrown up that arc over and fall back, catching the light
    const sec = ms / 1000;
    for (const d of drops) {
      const t = sec - d.delay;
      if (t <= 0) continue;
      const vx = Math.cos(d.a) * d.v * unit * 5.5;
      const vy = Math.sin(d.a) * d.v * unit * 5.5;
      const x = cx + vx * t;
      const y = cy + vy * t + 0.5 * unit * 22 * t * t; // gravity pulls them back down
      if (y > cy + unit * 0.4) continue; // back in the water
      const life = Math.max(0, 1 - t / 0.95);
      const r = Math.max(1.2, d.r * unit * (0.6 + 0.4 * life));
      ctx.globalAlpha = 0.85 * life;
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.5, dark ? "#bfe6ff" : "#9fcdf0");
      g.addColorStop(1, water);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  return {
    fall(v) {
      const { y, shrink, stretch } = at(v);
      // On screen it moves only a little (the page moves up past it), so the trail runs up behind it
      // by how much it has fallen into the page.
      const length = unit * 1.6 * v * v;
      const top = y - unit * 0.9 * shrink;
      const trail = Array.from({ length: TRAIL }, (_, i) => ({ x, y: top - length * (1 - i / (TRAIL - 1)) }));
      drawFall(x, y, (1 - 0.2 * stretch) * shrink, (1 + 0.38 * stretch) * shrink, v, trail);
    },
    impact(k) {
      drawImpact(x, toY, k);
    },
    dispose() {
      canvas.remove();
    },
  };
}
