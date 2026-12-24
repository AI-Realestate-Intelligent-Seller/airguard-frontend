/*
 * Keeps heavy 3D work (building a model, compiling its shaders) out of the way of movement.
 * Work waits for a moment when the page isn't scrolling (`whenStill`), and the Health → Wellness
 * curtain waits, while it covers the screen, for the models near it to finish (`whenPrepared`).
 */

import { isGliding } from "@/lib/glide";

/** Scrolling counts as over after this long without a scroll event (ms). */
const STILL_MS = 160;
let lastScroll = -Infinity;
if (typeof window !== "undefined") window.addEventListener("scroll", () => (lastScroll = performance.now()), { passive: true });

/** How long until the page counts as still (ms); 0 when it is. A glide sets off too slowly to send scroll events at first. */
export const untilStill = () => (isGliding() ? STILL_MS : Math.max(0, lastScroll + STILL_MS - performance.now()));

const rest = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Resolves once nothing on the page is moving. */
export async function whenStill() {
  for (let left = untilStill(); left > 0; left = untilStill()) await rest(left + 4);
}

/**
 * A pinned section stays inside the viewport (so it counts as visible) after a curtain or the next
 * section has covered it. Handoff marks it then, and nothing in it needs drawing or preparing.
 */
export const covered = (element: Element) => element.closest("[data-covered]") !== null;

/** Stages close to the screen whose 3D view isn't ready yet. */
const preparing = new Set<Element>();
export const startPreparing = (stage: Element) => void preparing.add(stage);
export const donePreparing = (stage: Element) => void preparing.delete(stage);

/** Resolves when every stage near the screen is ready, or after `max` ms. */
export async function whenPrepared(max: number, gone: () => boolean = () => false) {
  const until = performance.now() + max;
  while (!gone() && performance.now() < until && [...preparing].some((s) => s.isConnected && !covered(s))) await rest(60);
}
