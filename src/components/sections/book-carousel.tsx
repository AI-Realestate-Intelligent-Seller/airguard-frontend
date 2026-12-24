"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Headphones } from "lucide-react";
import { useMotionPreference as useReducedMotion } from "@/hooks/use-motion-preference";
import type { StoreBook } from "@/data/book-store";
import { EASE } from "@/lib/motion";

/*
 * The Book Store shelf as a 3D carousel: every title as a real book (cover, spine wrapped in the
 * cover art, page edges, a top edge, a contact shadow on the floor) standing on a gentle arc,
 * seen slightly from above under soft studio light. The centre book stands forward, lifted and
 * square to the viewer; the books on either side turn in toward it and step back along the arc.
 *
 *  - drag or swipe it (with momentum: a flick carries on and settles on the nearest book)
 *  - click a side book to bring it to the centre, or use the arrows, the dots or ← / →
 *  - left alone it drifts on by itself, one book every few seconds (not while hovered, focused,
 *    off screen or under reduced motion)
 * Motion is a critically damped spring, written straight to the DOM from one animation loop. The
 * centre book's title, edition, price and store link sit underneath and change with it.
 */

const price = (n: number) => `$${n.toFixed(2)}`;
/** Spring stiffness (critically damped). */
const K = 42;
/** Drift: idle time before it starts, and time per book (ms). */
const DRIFT_AFTER = 3500;
const DRIFT_EVERY = 4200;

/** Where a book sits relative to the centre (-n/2 … n/2), wrapping round so the shelf is endless. */
const wrap = (d: number, n: number) => ((((d + n / 2) % n) + n) % n) - n / 2;

export function BookCarousel({ books }: { books: (StoreBook & { coverPosition?: string })[] }) {
  const reduce = useReducedMotion();
  const n = books.length;
  const stageRef = useRef<HTMLDivElement>(null);
  const bookRefs = useRef<(HTMLDivElement | null)[]>([]);
  const api = useRef<{ go: (i: number) => void; step: (d: number) => void }>({ go: () => {}, step: () => {} });
  const [active, setActive] = useState(0);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let pos = 0; // continuous: 2.4 = 40% of the way from book 2 to book 3
    let vel = 0;
    let target = 0;
    let W = 200; // book width (px)
    let gap = 160; // spacing along the arc (px)
    let dragging = false;
    let dragX = 0;
    let dragPos = 0;
    let lastX = 0;
    let lastT = 0;
    let flick = 0;
    let moved = 0;
    let pressed: number | null = null; // the book under the pointer when it went down
    let hovered = false;
    let focused = false;
    let visible = true;
    let lastAct = performance.now();
    let lastDrift = 0;
    let shown = 0;
    let drawnAt = NaN; // the position last drawn
    let raf = 0;
    let prev = performance.now();

    const measure = () => {
      const w = stage.clientWidth;
      W = Math.round(Math.min(230, Math.max(132, w * 0.24)));
      gap = W * (w < 640 ? 0.62 : 0.74);
      stage.style.setProperty("--bw", `${W}px`);
      stage.style.setProperty("--bh", `${Math.round(W * 1.5)}px`);
      stage.style.setProperty("--bt", `${Math.round(W * 0.13)}px`);
      drawnAt = NaN; // laid out anew: draw again even if nothing is moving
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);

    const render = () => {
      bookRefs.current.forEach((el, i) => {
        if (!el) return;
        const d = wrap(i - pos, n);
        const a = Math.abs(d);
        const s = Math.sign(d);
        const near = Math.min(1, a); // 0 at the centre, 1 one place out
        // along an arc: out to the side, back into depth, turned in toward the centre
        const x = d * gap * (1 - Math.min(a, 3) * 0.04);
        const z = -Math.pow(a, 1.25) * W * 0.62 + (1 - near) * W * 0.28;
        const ry = -s * (near * 42 + Math.max(0, a - 1) * 6);
        const y = (1 - near) * -W * 0.08; // the centre book is lifted
        const scale = 1 + (1 - near) * 0.06;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        el.style.opacity = a > 3.2 ? `${Math.max(0, 1 - (a - 3.2) / 0.6)}` : "1";
        el.style.zIndex = `${100 - Math.round(a * 10)}`;
        el.style.setProperty("--shade", `${Math.min(0.55, a * 0.16)}`); // books further back sit in less light
        el.style.setProperty("--sheen", `${(50 + d * 38).toFixed(1)}%`); // the gloss slides across as it turns
        el.style.pointerEvents = a > 3 ? "none" : "auto";
      });
      const now = ((Math.round(pos) % n) + n) % n;
      if (now !== shown) {
        shown = now;
        setActive(now);
      }
    };

    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (t - prev) / 1000);
      prev = t;
      if (!visible || document.hidden) return;
      // drifts on by itself when left alone
      if (!reduce && !dragging && !hovered && !focused && t - lastAct > DRIFT_AFTER && t - lastDrift > DRIFT_EVERY) {
        lastDrift = t;
        target = Math.round(target) + 1;
      }
      if (!dragging) {
        if (reduce) {
          pos = target;
          vel = 0;
        } else {
          const acc = K * (target - pos) - 2 * Math.sqrt(K) * vel;
          vel += acc * dt;
          pos += vel * dt;
          if (Math.abs(target - pos) < 0.0005 && Math.abs(vel) < 0.001) {
            pos = target;
            vel = 0;
          }
        }
      }
      if (pos !== drawnAt) {
        drawnAt = pos;
        render();
      }
    };
    raf = requestAnimationFrame(frame);

    const act = () => {
      lastAct = performance.now();
      lastDrift = lastAct;
    };
    /** Nearest route to book `i` from where the carousel is now (it wraps round). */
    const go = (i: number) => {
      act();
      target = Math.round(pos) + wrap(i - Math.round(pos), n);
    };
    const step = (d: number) => {
      act();
      target = Math.round(target) + d;
    };
    api.current = { go, step };

    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const hit = (e.target as HTMLElement).closest<HTMLElement>("[data-book]");
      pressed = hit ? Number(hit.dataset.book) : null;
      dragging = true;
      dragX = lastX = e.clientX;
      dragPos = pos;
      lastT = performance.now();
      flick = 0;
      moved = 0;
      vel = 0;
      act();
      stage.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const now = performance.now();
      moved = Math.max(moved, Math.abs(e.clientX - dragX));
      pos = dragPos - (e.clientX - dragX) / gap;
      const dtm = Math.max(1, now - lastT);
      flick = 0.8 * flick + 0.2 * (-(e.clientX - lastX) / gap / (dtm / 1000)); // books per second
      lastX = e.clientX;
      lastT = now;
    };
    const up = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      stage.releasePointerCapture?.(e.pointerId);
      act();
      if (moved < 6) {
        // a click: bring that book to the centre
        if (pressed !== null) go(pressed);
        return;
      }
      // momentum: carry on in the direction of the flick, then settle on a book
      target = Math.round(pos + Math.max(-3, Math.min(3, flick * 0.35)));
      vel = flick * 0.6;
    };
    const enter = () => (hovered = true);
    const leave = () => (hovered = false);
    const fin = () => (focused = true);
    const fout = () => (focused = false);
    stage.addEventListener("pointerdown", down);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
    stage.addEventListener("pointerenter", enter);
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("focusin", fin);
    stage.addEventListener("focusout", fout);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(stage);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      stage.removeEventListener("pointerdown", down);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerup", up);
      stage.removeEventListener("pointercancel", up);
      stage.removeEventListener("pointerenter", enter);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("focusin", fin);
      stage.removeEventListener("focusout", fout);
    };
  }, [n, reduce]);

  const book = books[active];
  const pad = (k: number) => String(k).padStart(2, "0");

  return (
    <div className="mt-10 md:mt-14">
      <div
        ref={stageRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="Orrington Publishing books"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            api.current.step(1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            api.current.step(-1);
          }
        }}
        className="book-stage relative h-[calc(var(--bh,330px)+140px)] cursor-grab touch-pan-y select-none overflow-hidden rounded-[28px] outline-none focus-visible:ring-2 focus-visible:ring-brand-500 active:cursor-grabbing"
        style={{ perspective: "1700px", perspectiveOrigin: "50% 30%" } as CSSProperties}
      >
        {/* studio light: a soft key from above and a floor that fades into the page */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-[-30%] h-[90%] w-[70%] -translate-x-1/2 rounded-full bg-white/70 blur-3xl dark:bg-[#4f86ff]/10" />
          <div className="absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-navy/[0.06] to-transparent dark:from-black/30" />
        </div>
        <div className="absolute left-1/2 top-[52%]" style={{ transformStyle: "preserve-3d" }}>
          {books.map((b, i) => (
            <div
              key={b.id}
              ref={(el) => {
                bookRefs.current[i] = el;
              }}
              data-book={i}
              aria-hidden="true"
              className="book3d absolute"
              style={{ "--cover": `url(${b.cover.src})` } as CSSProperties}
            >
              {/* contact shadow on the floor */}
              <div className="book3d-shadow" />
              {/* cover */}
              <div className="book3d-face book3d-front">
                <Image
                  src={b.cover}
                  alt=""
                  fill
                  sizes="230px"
                  draggable={false}
                  className="object-cover"
                  style={{ objectPosition: b.coverPosition ?? "50% 50%" }}
                />
                <span className="book3d-hinge" />
                <span className="book3d-gloss" />
                <span className="book3d-shade" />
              </div>
              <div className="book3d-face book3d-spine" style={{ backgroundPosition: b.coverPosition ? "0 50%" : "0 0" }} />
              <div className="book3d-face book3d-pages" />
              <div className="book3d-face book3d-top" />
              <div className="book3d-face book3d-back" />
            </div>
          ))}
        </div>
        <p className="pointer-events-none absolute bottom-4 left-1/2 hidden -translate-x-1/2 text-[11px] font-medium text-navy/45 md:block dark:text-white/45">
          Drag, or click a book
        </p>
      </div>

      {/* the centre book */}
      <div className="mx-auto mt-6 flex max-w-3xl flex-col items-center text-center">
        <div aria-live="polite" className="min-h-[96px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={book.id}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } }}
              exit={{ opacity: 0, ...(reduce ? null : { y: -8 }), transition: { duration: 0.2, ease: "easeIn" } }}
            >
              <p className="flex items-center justify-center gap-2 text-xs font-medium uppercase tracking-[0.08em] text-navy/50 dark:text-white/50">
                <span className="tabular-nums">
                  {pad(active + 1)} / {pad(n)}
                </span>
                {active === 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-navy px-2 py-0.5 text-[10px] font-semibold text-white dark:bg-white dark:text-navy">
                    <Headphones className="size-3" aria-hidden="true" /> New
                  </span>
                )}
                {book.was && <span className="rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-semibold text-white">Sale</span>}
              </p>
              <h3 lang={book.lang} className="mt-2 text-2xl font-medium tracking-tight text-navy md:text-3xl dark:text-white">
                {book.title}
              </h3>
              <p className="mt-1 text-sm text-navy/60 dark:text-white/60">
                {book.note && <span lang={book.lang}>{book.note} · </span>}
                {book.was && (
                  <>
                    <span className="sr-only">Was </span>
                    <s className="mr-1.5 text-navy/40 dark:text-white/40">{price(book.was)}</s>
                    <span className="sr-only">, now </span>
                  </>
                )}
                <span className="font-semibold text-navy dark:text-white">{price(book.price)}</span>
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button
            type="button"
            onClick={() => api.current.step(-1)}
            aria-label="Previous book"
            className="grid size-11 place-items-center rounded-full border border-navy/15 text-navy transition-colors hover:border-navy hover:bg-navy hover:text-white dark:border-white/20 dark:text-white dark:hover:bg-white dark:hover:text-navy"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
          </button>
          <a
            href={book.href}
            target="_blank"
            rel="noopener noreferrer"
            data-cta="primary"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-navy px-6 text-sm font-medium text-white transition-colors hover:bg-brand-500 dark:bg-white dark:text-navy dark:hover:bg-brand-200"
          >
            View in store
            <ArrowUpRight className="size-4" aria-hidden="true" />
            <span className="sr-only">: {book.title} (opens in a new tab)</span>
          </a>
          <button
            type="button"
            onClick={() => api.current.step(1)}
            aria-label="Next book"
            className="grid size-11 place-items-center rounded-full border border-navy/15 text-navy transition-colors hover:border-navy hover:bg-navy hover:text-white dark:border-white/20 dark:text-white dark:hover:bg-white dark:hover:text-navy"
          >
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-5 flex items-center gap-1" role="group" aria-label="Choose a book">
          {books.map((b, i) => (
            <button
              key={b.id}
              type="button"
              onClick={() => api.current.go(i)}
              aria-label={b.title}
              aria-current={i === active ? "true" : undefined}
              className="grid h-7 min-w-5 place-items-center"
            >
              <span className={`block h-1.5 rounded-full transition-all duration-300 ${i === active ? "w-6 bg-navy dark:bg-white" : "w-1.5 bg-navy/25 dark:bg-white/30"}`} />
            </button>
          ))}
        </div>
      </div>

      {/* every title, for screen readers and keyboard users who prefer a list */}
      <ul className="sr-only">
        {books.map((b) => (
          <li key={b.id}>
            <a href={b.href} target="_blank" rel="noopener noreferrer" lang={b.lang}>
              {b.title}
              {b.note ? `, ${b.note}` : ""}, {price(b.price)} (opens in a new tab)
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
