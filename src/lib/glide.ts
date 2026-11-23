/*
 * Self-playing scroll: glides the page to a position over a set time, for the home page's
 * sections that play themselves (the hand-off curtains, the Book Store film). Wheel / keys /
 * swipes downward ride along (the glide keeps its pace); anything upward cancels it at once.
 * Only one glide runs at a time; others can wait for it to end (whenGlideEnds).
 */

/** A gentle start and landing with an even pace in the middle, so words on screen can be read. */
export const easeGlide = (k: number) => (k < 0.2 ? 2.5 * k * k : k > 0.8 ? 1 - 2.5 * (1 - k) * (1 - k) : 0.1 + (k - 0.2) * 1.3333);

let current: (() => void) | null = null;
const waiting = new Set<() => void>();

/** Whether a glide is running. */
export const isGliding = () => current !== null;

/** Run `cb` once no glide is running (now, if none is). Returns a cancel function. */
export function whenGlideEnds(cb: () => void) {
  if (!current) {
    cb();
    return () => {};
  }
  waiting.add(cb);
  return () => void waiting.delete(cb);
}

/**
 * Eased scroll to `target()` (re-measured every frame) over `ms`. `onDone(finished)` runs once,
 * whether the glide finished or was cancelled. Returns a stop function (which cancels it).
 */
export function glideTo(target: () => number, ms: number, onDone: (finished: boolean) => void = () => {}, ease = easeGlide) {
  current?.(); // one at a time
  const root = document.documentElement;
  const prevBehavior = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto"; // the global smooth-scroll would fight each step
  const from = window.scrollY;
  const t0 = performance.now();
  let raf = 0;
  let touchY = 0;
  let ended = false;
  const end = (finished: boolean) => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(raf);
    root.style.scrollBehavior = prevBehavior;
    window.removeEventListener("wheel", wheel);
    window.removeEventListener("keydown", key);
    window.removeEventListener("touchstart", touchStart);
    window.removeEventListener("touchmove", touchMove);
    if (current === stop) current = null;
    onDone(finished);
    if (!current) {
      const cbs = [...waiting];
      waiting.clear();
      cbs.forEach((cb) => cb());
    }
  };
  const stop = () => end(false);
  const wheel = (e: WheelEvent) => e.deltaY < 0 && stop();
  const key = (e: KeyboardEvent) => ["ArrowUp", "PageUp", "Home"].includes(e.key) && stop();
  const touchStart = (e: TouchEvent) => (touchY = e.touches[0]?.clientY ?? 0);
  const touchMove = (e: TouchEvent) => (e.touches[0]?.clientY ?? 0) - touchY > 12 && stop(); // finger pulling down = scrolling up
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / ms);
    window.scrollTo(0, from + (target() - from) * ease(k));
    if (k < 1) raf = requestAnimationFrame(step);
    else end(true);
  };
  window.addEventListener("wheel", wheel, { passive: true });
  window.addEventListener("keydown", key);
  window.addEventListener("touchstart", touchStart, { passive: true });
  window.addEventListener("touchmove", touchMove, { passive: true });
  current = stop;
  raf = requestAnimationFrame(step);
  return stop;
}
