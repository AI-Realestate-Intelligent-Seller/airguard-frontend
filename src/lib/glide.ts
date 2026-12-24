/*
 * Self-playing scroll: glides the page to a position over a set time, for the home page's
 * sections that play themselves (the hand-off curtains, the Book Store film). Any manual scroll
 * cancels the glide, including momentum from a gesture already in progress.
 * Only one glide runs at a time; others can wait for it to end (whenGlideEnds).
 */

/**
 * An ease described by its speed: `speed(k)` for k in 0..1 (any scale), turned into a position
 * curve that starts at 0 and ends at 1. As long as the speed is continuous, the motion is too.
 */
function easeFromSpeed(speed: (k: number) => number) {
  const N = 240;
  const at = new Float64Array(N + 1);
  for (let i = 1; i <= N; i++) at[i] = at[i - 1] + (speed((i - 1) / N) + speed(i / N)) / 2;
  return (k: number) => {
    if (k <= 0) return 0;
    if (k >= 1) return 1;
    const i = Math.floor(k * N);
    return (at[i] + (at[i + 1] - at[i]) * (k * N - i)) / at[N];
  };
}
const smoothstep = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};
/** Speed that builds up and dies away softly over `ramp` (share of the time) at each end. */
const softEnds = (k: number, ramp: number) => smoothstep(k / ramp) * smoothstep((1 - k) / ramp);

/** A gentle start and landing with an even pace in the middle. */
export const easeGlide = easeFromSpeed((k) => softEnds(k, 0.3));
/** The same, nearly all of it at an even pace (for playing a film). */
export const easeFilm = easeFromSpeed((k) => softEnds(k, 0.1));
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
 * Eased scroll, down or up, to `target()` (re-measured every frame) over `ms`. `onDone(finished)` runs once,
 * whether the glide finished or was cancelled. Returns a stop function (which cancels it).
 */
export function glideTo(target: () => number, ms: number, onDone: (finished: boolean) => void = () => {}, ease = easeGlide) {
  current?.(); // one at a time
  const from = window.scrollY;
  const t0 = performance.now() + 120; // let an in-flight gesture finish first
  let expected = from;
  let raf = 0;
  let ended = false;
  const end = (finished: boolean) => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(raf);
    window.removeEventListener("wheel", wheel);
    window.removeEventListener("keydown", key);
    window.removeEventListener("pointerdown", stop);
    window.removeEventListener("touchmove", stop);
    if (current === stop) current = null;
    onDone(finished);
    if (!finished) waiting.clear();
    if (!current) {
      const cbs = [...waiting];
      waiting.clear();
      cbs.forEach((cb) => cb());
    }
  };
  const stop = () => end(false);
  const wheel = (e: WheelEvent) => { if (e.deltaY) stop(); };
  const key = (e: KeyboardEvent) => {
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key)) stop();
  };
  const step = (now: number) => {
    // Scrollbar drags and inertial scrolling may arrive without a wheel event.
    if (Math.abs(window.scrollY - expected) > 1) return stop();
    if (now < t0) {
      raf = requestAnimationFrame(step);
      return;
    }
    const k = Math.min(1, (now - t0) / ms);
    const endY = target();
    if (Math.abs(endY - from) < 1) return end(true);
    expected = from + (endY - from) * ease(k);
    window.scrollTo({ top: expected, behavior: "instant" });
    if (k < 1) raf = requestAnimationFrame(step);
    else end(true);
  };
  window.addEventListener("wheel", wheel, { passive: true });
  window.addEventListener("keydown", key);
  window.addEventListener("pointerdown", stop, { passive: true });
  window.addEventListener("touchmove", stop, { passive: true });
  current = stop;
  raf = requestAnimationFrame(step);
  return stop;
}
