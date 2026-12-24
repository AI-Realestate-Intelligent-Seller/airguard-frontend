"use client";

import { useRef } from "react";
import { motion, useMotionValue, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { productLayout, type } from "@/components/products/type";
import { ZEEMAN_VIDEO_URL, qdduPhotos, qdduPhysics } from "@/data/quantum-defense";
import { useMotionPreference } from "@/hooks/use-motion-preference";
import { useSoftProgress } from "@/hooks/use-soft-progress";
import { cn } from "@/lib/utils";
import { ImageReveal, Rise } from "./qddu-effects";

/** The physics QDDU is built on. One control turns the field up in both sketches. */
export function QdduTechnology() {
  return (
    <section id="technology" aria-labelledby="technology-title" className={cn(productLayout.section, "scroll-mt-20 bg-background")}>
      <div className="mx-auto max-w-[1400px] px-5 md:px-10 xl:px-[4vw]">
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className={type.eyebrow}>Technology</p>
            <h2 id="technology-title" className={cn(type.h2, "mt-3 lg:text-5xl")}>
              <Rise>Strong fields, quantum-scale effects</Rise>
            </h2>
            <p className={cn(type.body, "mt-4")}>
              Both models combine a magnetic field with either an electromagnetic pulse or an electric field. Two effects motivated the design. The demonstration does not measure either effect.
            </p>
          </div>
          <figure>
            <ImageReveal {...qdduPhotos.field} sizes="(min-width: 1024px) 46vw, 92vw" className="aspect-[16/9]" />
            <figcaption className="mt-3 text-sm text-muted-foreground">Illustration of the field from the promo video, not a measurement.</figcaption>
          </figure>
        </div>
        <FieldLab />
      </div>
    </section>
  );
}

function FieldLab() {
  const reduce = useMotionPreference();
  const ref = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const taken = useRef(false);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.8", "center 0.5"] });
  const soft = useSoftProgress(scrollYProgress);
  /** Field strength, 0 to 1. The scroll turns it up until the visitor takes the control. */
  const field = useMotionValue(0.8);
  useMotionValueEvent(soft, "change", (v) => {
    if (!taken.current && !reduce) field.set(v * 0.8);
  });
  useMotionValueEvent(field, "change", (v) => {
    if (range.current) range.current.value = String(Math.round(v * 100));
  });

  return (
    <div ref={ref} className={cn(productLayout.card, "qddu-card mt-12 overflow-hidden rounded-3xl md:mt-16")}>
      <div className="grid md:grid-cols-2">
        {qdduPhysics.map((p) => {
          const amber = p.id === "stark";
          return (
            <div key={p.id} className={cn("flex flex-col p-5 md:p-9", amber && "border-border max-md:border-t md:border-s")}>
              <Levels effect={p.id} field={field} className={amber ? "text-amber-600 dark:text-amber-300" : "text-brand-500 dark:text-brand-300"} />
              <p className={cn(type.label, "mt-6")}>{p.field}</p>
              <h3 className="mt-1 text-2xl font-medium tracking-tight text-navy md:text-3xl">{p.name}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">{p.line}</p>
              {!amber && (
                <a href={ZEEMAN_VIDEO_URL} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 self-start text-sm font-medium text-brand-600 underline underline-offset-4 dark:text-brand-300">
                  Watch a video on the Zeeman effect
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </a>
              )}
            </div>
          );
        })}
      </div>
      <Reveal className="grid items-center gap-x-8 gap-y-1 border-t border-border bg-brand-500/[0.05] px-5 py-5 md:px-9 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
        <label htmlFor="qddu-field" className="text-base font-medium text-navy">Field strength</label>
        <input
          ref={range}
          id="qddu-field"
          type="range"
          min={0}
          max={100}
          defaultValue={80}
          onChange={(e) => {
            taken.current = true;
            field.set(Number(e.target.value) / 100);
          }}
          className="h-11 w-full cursor-pointer accent-[#3569d4]"
        />
        <p className="text-sm text-muted-foreground">Move the slider. Simplified sketch, not a measurement.</p>
      </Reveal>
    </div>
  );
}

/** Energy levels: a magnetic field splits one level evenly (Zeeman); an electric field shifts and splits it (Stark). */
function Levels({ effect, field, className }: { effect: "zeeman" | "stark"; field: MotionValue<number>; className: string }) {
  const ends = effect === "zeeman" ? [(f: number) => -62 * f, () => 0, (f: number) => 62 * f] : [(f: number) => 24 * f * f, (f: number) => 66 * f * f];
  const glow = useTransform(field, [0, 1], [0.05, 0.22]);
  return (
    <svg viewBox="0 0 480 180" aria-hidden="true" className={cn("h-auto w-full", className)}>
      <motion.rect x="186" y="6" width="288" height="168" rx="18" fill="currentColor" style={{ opacity: glow }} />
      <path d="M156 90H456" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 8" opacity=".5" />
      <path d="M12 90H156" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      {ends.map((end, i) => (
        <Level key={i} field={field} end={end} />
      ))}
    </svg>
  );
}
function Level({ field, end }: { field: MotionValue<number>; end: (f: number) => number }) {
  const d = useTransform(field, (f) => `M156 90L238 ${(90 + end(f)).toFixed(2)}H456`);
  return <motion.path d={d} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />;
}
