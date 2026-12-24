"use client";

import { useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { animate, motion, useMotionTemplate, useMotionValue, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import { ArrowUpRight, ChevronsLeftRight } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { productLayout, type } from "@/components/products/type";
import { buttonVariants } from "@/components/ui/button";
import { QDDU_PATH, qdduCompareRows, qdduModels, qdduQuoteHref } from "@/data/quantum-defense";
import { useMotionPreference } from "@/hooks/use-motion-preference";
import { useSoftProgress } from "@/hooks/use-soft-progress";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Rise } from "./qddu-effects";

/*
 * The two models on one stage. Both renders share the same camera, so a divider can wipe one into
 * the other: EMP (blue) on the left, electric field (amber) on the right. The scroll moves the
 * divider to the middle; from the first touch it belongs to the visitor. The list below runs down
 * the same centre line. The stage and the list keep left-to-right order in Arabic, so that each
 * model's column stays under its own side of the picture.
 */

const [emp, electric] = qdduModels;
const VIEWS = [
  { id: "emp", label: "EMP", at: 100 },
  { id: "both", label: "Side by side", at: 50 },
  { id: "electric", label: "Electric field", at: 0 },
] as const;
const viewAt = (v: number) => (v > 92 ? "emp" : v < 8 ? "electric" : "both");
const clamp = (v: number) => Math.min(100, Math.max(0, v));

export function QdduCompare() {
  return (
    <section id="models" aria-labelledby="models-title" className={cn(productLayout.section, "scroll-mt-20 overflow-x-clip bg-secondary/50 dark:bg-[var(--qddu-band)]")}>
      <div className="mx-auto max-w-[1400px] px-5 md:px-10 xl:px-[4vw]">
        <div className="mx-auto max-w-2xl text-center">
          <p className={type.eyebrow}>Compare models</p>
          <h2 id="models-title" className={cn(type.h2, "mt-3 lg:text-5xl")}>
            <Rise>EMP or electric field?</Rise>
          </h2>
          <Reveal delay={0.1}>
            <p className={cn(type.body, "mt-4")}>Both models use a magnetic field. The difference is the second field each one adds.</p>
          </Reveal>
        </div>
        <Stage />
        <HeadToHead />
      </div>
    </section>
  );
}

function Stage() {
  const reduce = useMotionPreference();
  const ref = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const taken = useRef(false);
  /** Where a press began, and whether it has become a drag. */
  const press = useRef<{ x: number; y: number; on: boolean } | null>(null);
  const [view, setView] = useState<string>("both");

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "center 0.55"] });
  const soft = useSoftProgress(scrollYProgress);
  /** Where the divider stands, in % from the left. 100 shows only the EMP model. */
  const pos = useMotionValue(50);
  useMotionValueEvent(soft, "change", (v) => {
    if (!taken.current && !reduce) pos.set(88 - 38 * v);
  });
  useMotionValueEvent(pos, "change", (v) => {
    setView(viewAt(v));
    if (range.current) range.current.value = String(Math.round(v));
  });

  // The wipe is two opposite slides, a window and its picture: moving layers needs no repainting.
  const windowX = useMotionTemplate`translate3d(${pos}%, 0, 0)`;
  const pictureX = useTransform(pos, (v) => `translate3d(${-v}%, 0, 0)`);
  /** The round handle stops short of the edges, so it is never cut off. */
  const grip = useMotionTemplate`clamp(34px, ${pos}%, 100% - 34px)`;
  const empOpacity = useTransform(pos, [8, 28], [0, 1]);
  const electricOpacity = useTransform(pos, [72, 92], [1, 0]);

  const take = () => {
    taken.current = true;
    pos.stop();
  };
  const glide = (to: number) => {
    take();
    if (reduce) pos.set(to);
    else animate(pos, to, { duration: 0.9, ease: EASE });
  };
  const follow = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    take();
    pos.set(clamp(((e.clientX - box.left) / box.width) * 100));
  };

  return (
    <div dir="ltr" className="mt-10 md:mt-14">
      <div
        ref={ref}
        className="relative h-[clamp(330px,92vw,420px)] cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-3xl border border-border md:h-[clamp(420px,42vw,580px)]"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          // A finger may only be scrolling past, so touch waits for a clearly sideways move.
          press.current = { x: e.clientX, y: e.clientY, on: e.pointerType === "mouse" };
          if (press.current.on) follow(e);
        }}
        onPointerMove={(e) => {
          const p = press.current;
          if (!p) return;
          const dx = Math.abs(e.clientX - p.x);
          if (!p.on && dx > 6 && dx > Math.abs(e.clientY - p.y)) p.on = true;
          if (p.on) follow(e);
        }}
        onPointerUp={() => (press.current = null)}
        onPointerCancel={() => (press.current = null)}
      >
        <Unit src="emp" className="bg-[radial-gradient(60%_70%_at_50%_52%,#ffffff,#d5e1f7)] dark:bg-[radial-gradient(60%_70%_at_50%_52%,#94b6f2,#24427f)]" />
        <motion.div className="absolute inset-0 overflow-hidden will-change-transform" style={{ transform: windowX }}>
          <motion.div className="absolute inset-0 will-change-transform" style={{ transform: pictureX }}>
            <Unit src="electric" className="bg-[radial-gradient(60%_70%_at_50%_52%,#ffffff,#f6e3ba)] dark:bg-[radial-gradient(60%_70%_at_50%_52%,#ecd49b,#6d5220)]" />
          </motion.div>
        </motion.div>

        <motion.div style={{ opacity: empOpacity }} className="pointer-events-none absolute left-3 top-3 max-w-[46%] md:left-6 md:top-6">
          <Tag name="EMP model" field={emp.field} dot="bg-[#3569d4] dark:bg-[#86b7ff]" />
        </motion.div>
        <motion.div style={{ opacity: electricOpacity }} className="pointer-events-none absolute right-3 top-3 max-w-[46%] md:right-6 md:top-6">
          <Tag name="Electric-field model" field={electric.field} dot="bg-amber-500 dark:bg-amber-300" />
        </motion.div>

        <input
          ref={range}
          type="range"
          min={0}
          max={100}
          defaultValue={50}
          aria-label="Slide to compare the EMP model with the electric-field model"
          onChange={(e) => {
            take();
            pos.set(Number(e.target.value));
          }}
          className="peer sr-only"
        />
        <motion.div aria-hidden="true" style={{ transform: windowX }} className="pointer-events-none absolute inset-0 will-change-transform">
          <i className="absolute inset-y-0 -left-px w-0.5 bg-[#fff] shadow-[0_0_16px_rgba(15,30,60,0.45)]" />
        </motion.div>
        <motion.span
          aria-hidden="true"
          style={{ left: grip }}
          className="pointer-events-none absolute top-[74%] -ml-6 -mt-6 grid size-12 place-items-center rounded-full bg-[#fff] text-[#1c3564] shadow-[0_10px_30px_-6px_rgba(15,30,60,0.6)] peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-[#3569d4] md:-ml-7 md:-mt-7 md:size-14"
        >
          <ChevronsLeftRight className="size-6" />
        </motion.span>
      </div>

      <div className="mt-4 flex justify-center">
        <div role="group" aria-label="Show" className="flex rounded-full border border-border bg-card p-1 shadow-sm">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={view === v.id}
              onClick={() => glide(v.at)}
              className="min-h-[44px] whitespace-nowrap rounded-full px-2.5 text-[13px] font-medium text-navy min-[375px]:px-4 sm:px-5 sm:text-sm transition-colors aria-pressed:bg-brand-500 aria-pressed:text-white"
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Unit({ src, className }: { src: "emp" | "electric"; className: string }) {
  return (
    <div className={cn("absolute inset-0", className)}>
      <div aria-hidden="true" className="absolute inset-x-[16%] bottom-[2%] h-[26%] bg-[radial-gradient(closest-side,rgba(10,20,45,0.34),transparent)] md:inset-x-[24%]" />
      <Image
        src={`/images/site/quantum-defense/${src}.webp`}
        alt={src === "emp" ? "QDDU EMP model with metal push-buttons" : "QDDU electric-field concept with yellow controls"}
        fill
        draggable={false}
        sizes="(min-width: 768px) 720px, 92vw"
        className="object-contain px-4 pb-6 pt-24 md:pb-10 md:pt-16"
      />
    </div>
  );
}

function Tag({ name, field, dot }: { name: string; field: string; dot: string }) {
  return (
    <div dir="auto" className="rounded-2xl bg-white/90 px-3.5 py-2.5 text-navy shadow-sm md:px-5 md:py-3.5">
      <p className="flex items-center gap-2 text-sm font-medium leading-snug md:text-lg">
        <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full md:size-2.5", dot)} />
        <span>{name}</span>
      </p>
      <p className="mt-0.5 text-sm leading-snug text-navy/75 max-md:hidden">{field}</p>
    </div>
  );
}

/** Row by row down the centre line. On phones each row's name sits above its two answers. */
function HeadToHead() {
  const row = "grid grid-cols-2 md:grid-cols-[minmax(0,1fr)_200px_minmax(0,1fr)]";
  const name = "col-span-2 text-center md:order-2 md:col-span-1 md:self-center";
  const left = "border-r border-border px-3 text-center md:order-1 md:border-0 md:px-6 md:text-right";
  const right = "px-3 text-center md:order-3 md:px-6 md:text-left";
  return (
    <div dir="ltr" className={cn(productLayout.card, "qddu-card mt-6 overflow-hidden rounded-3xl")}>
      <div role="table" aria-labelledby="models-title">
        <div role="row" className="sr-only">
          <span role="columnheader">Feature</span>
          <span role="columnheader">{emp.name}</span>
          <span role="columnheader">{electric.name}</span>
        </div>

        <div role="row" className={cn(row, "relative items-stretch border-b border-border")}>
          <p role="rowheader" className={cn(type.label, name, "pt-6 md:pt-0")}>Second field</p>
          <div role="cell" className={cn(left, "py-5 md:bg-[linear-gradient(270deg,transparent,rgb(53_105_212/0.12))] md:py-9")}>
            <PulseMark />
            <p dir="auto" className="mt-3 text-xl font-medium tracking-tight text-brand-600 md:text-right md:text-4xl dark:text-brand-300">EMP pulse</p>
          </div>
          <div role="cell" className={cn(right, "py-5 md:bg-[linear-gradient(90deg,transparent,rgb(217_152_30/0.16))] md:py-9")}>
            <FieldMark />
            <p dir="auto" className="mt-3 text-xl font-medium tracking-tight text-amber-800 md:text-left md:text-4xl dark:text-amber-200">Electric field</p>
          </div>
        </div>

        {qdduCompareRows.map((r, i) => (
          <Reveal key={r.label} delay={i * 0.05}>
            <div role="row" className={cn(row, "border-b border-border py-4 md:py-5")}>
              <p role="rowheader" className={cn(type.label, name, "max-md:mb-2")}>{r.label}</p>
              <p role="cell" dir="auto" className={cn(left, "self-center text-sm leading-relaxed text-navy md:text-base")}>{r.emp}</p>
              <p role="cell" dir="auto" className={cn(right, "self-center text-sm leading-relaxed md:text-base", r.open ? "text-muted-foreground" : "text-navy")}>{r.electric}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-[minmax(0,1fr)_200px_minmax(0,1fr)]">
        <Actions id={emp.id} name={emp.name} className={cn(left, "md:col-start-1 md:items-end")} />
        <Actions id={electric.id} name={electric.name} className={cn(right, "md:col-start-3 md:items-start")} />
      </div>
      <p dir="auto" className="border-t border-border px-5 py-4 text-center text-sm leading-relaxed text-muted-foreground">
        The electric-field model is shown as a concept, using the photographed QDDU housing. Final controls and specifications may differ.
      </p>
    </div>
  );
}

function Actions({ id, name, className }: { id: string; name: string; className: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-1 py-6", className)}>
      <Link href={qdduQuoteHref(name)} aria-label={`Request a quote: ${name}`} className={cn(buttonVariants(), "h-12 w-full max-w-[220px] whitespace-normal px-2 leading-tight sm:px-6")}>
        Request a quote
      </Link>
      <Link
        href={`${QDDU_PATH}?variant=${id}#qddu`}
        aria-label={`Explore in 3D: ${name}`}
        className="inline-flex min-h-[44px] w-full max-w-[220px] items-center justify-center gap-1 text-sm font-medium text-brand-600 underline-offset-4 hover:underline dark:text-brand-300"
      >
        Explore in 3D
        <ArrowUpRight className="size-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

const drawn = (reduce: boolean, delay = 0) => ({
  hidden: { pathLength: reduce ? 1 : 0, opacity: reduce ? 1 : 0 },
  shown: { pathLength: 1, opacity: 1, transition: { duration: reduce ? 0 : 1.3, delay: reduce ? 0 : delay, ease: EASE } },
});
const mark = "inline-block h-12 w-auto max-w-full md:h-16";

/** One short burst on a flat line. */
function PulseMark() {
  const reduce = useMotionPreference();
  return (
    <motion.svg viewBox="0 0 200 64" aria-hidden="true" className={cn(mark, "text-brand-500 dark:text-brand-300")} initial="hidden" whileInView="shown" viewport={{ once: true, amount: 0.6 }}>
      <motion.path d="M4 34H70L78 24L88 58L100 5L112 54L121 26L128 34H196" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" variants={drawn(reduce, 0.15)} />
    </motion.svg>
  );
}

/** Steady lines from one plate to the other. */
function FieldMark() {
  const reduce = useMotionPreference();
  return (
    <motion.svg viewBox="0 0 200 64" aria-hidden="true" className={cn(mark, "text-amber-600 dark:text-amber-300")} initial="hidden" whileInView="shown" viewport={{ once: true, amount: 0.6 }}>
      <path d="M6 5V59M194 5V59" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      {[14, 32, 50].map((y, i) => (
        <motion.path key={y} d={`M20 ${y}H176M168 ${y - 6}L176 ${y}L168 ${y + 6}`} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" variants={drawn(reduce, 0.15 + i * 0.15)} />
      ))}
    </motion.svg>
  );
}
