"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { motion, useMotionTemplate, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "motion/react";
import { productLayout, type } from "@/components/products/type";
import { qdduSteps, type QdduStep } from "@/data/quantum-defense";
import { useMotionPreference } from "@/hooks/use-motion-preference";
import { useSoftProgress } from "@/hooks/use-soft-progress";
import { cn } from "@/lib/utils";
import { Rise } from "./qddu-effects";

const count = qdduSteps.length;
const number = (i: number) => String(i + 1).padStart(2, "0");
const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

/** One step's pictures. Each wipes up over the one before as its words reach the middle of the screen. */
function StepPicture({ step, index, at, current, reduce }: { step: QdduStep; index: number; at: MotionValue<number>; current: boolean; reduce: boolean }) {
  const shown = useTransform(at, (v) => (index === 0 ? 1 : reduce ? (v >= index ? 1 : 0) : smooth((v - index + 0.25) / 0.45)));
  const hidden = useTransform(shown, (v) => (1 - v) * 100);
  const clipPath = useMotionTemplate`inset(${hidden}% 0% 0% 0%)`;
  const scale = useTransform(shown, [0, 1], [1.16, 1]);
  const detailY = useTransform(shown, [0.4, 1], [40, 0]);
  const detail = useTransform(shown, [0.4, 1], [0, 1]);
  return (
    <motion.div className="absolute inset-0 overflow-hidden" style={{ clipPath }} aria-hidden={!current}>
      <motion.div className="absolute inset-0" style={reduce ? undefined : { scale }}>
        <Image src={step.image} alt={step.alt} fill sizes="(min-width: 1024px) 52vw, 1px" className="object-cover dark:brightness-[0.86]" />
      </motion.div>
      <motion.div
        className="absolute bottom-5 end-5 aspect-[4/3] w-[34%] overflow-hidden rounded-2xl shadow-[0_24px_50px_-20px_rgba(0,0,0,0.7)] ring-4 ring-white/90 dark:ring-[#16223a]"
        style={reduce || index === 0 ? undefined : { y: detailY, opacity: detail }}
      >
        <Image src={step.detail.image} alt={step.detail.alt} fill sizes="(min-width: 1024px) 18vw, 1px" className="object-cover dark:brightness-[0.86]" />
      </motion.div>
    </motion.div>
  );
}

/** Fills while its step is on screen. */
function StepBar({ at, index }: { at: MotionValue<number>; index: number }) {
  const scaleX = useTransform(at, (v) => Math.min(1, Math.max(0, v - index)));
  return (
    <span aria-hidden="true" className="mb-3 block h-1 overflow-hidden rounded-full bg-brand-500/20 dark:bg-brand-300/20">
      <motion.span className="block h-full origin-left rounded-full bg-brand-500 rtl:origin-right dark:bg-brand-300" style={{ scaleX }} />
    </span>
  );
}

/** How the unit is used: the steps scroll past on one side while their pictures change on the other. */
export function QdduStory() {
  const reduce = useMotionPreference();
  const ref = useRef<HTMLOListElement>(null);
  const [current, setCurrent] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start center", "end center"] });
  const soft = useSoftProgress(scrollYProgress);
  const at = useTransform(soft, (v) => v * count);
  useMotionValueEvent(at, "change", (v) => setCurrent(Math.min(count - 1, Math.max(0, Math.floor(v)))));

  return (
    <section id="anatomy" aria-labelledby="anatomy-title" className={cn(productLayout.section, "scroll-mt-20 bg-secondary/50 dark:bg-[var(--qddu-band)]")}>
      <div className="mx-auto max-w-[1400px] px-5 md:px-10 xl:px-[4vw]">
        <p className={type.eyebrow}>How it works · EMP model</p>
        <h2 id="anatomy-title" className={cn(type.h2, "mt-3 lg:text-5xl")}>
          <Rise>One unit, four steps</Rise>
        </h2>

        <div className="mt-10 grid lg:mt-0 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <ol ref={ref} className="grid gap-4 md:max-lg:grid-cols-2 lg:gap-0">
            {qdduSteps.map((step, i) => (
              <li
                key={step.id}
                aria-current={current === i ? "step" : undefined}
                className={cn("flex flex-col transition-opacity duration-500 max-lg:rounded-3xl max-lg:border max-lg:border-border max-lg:bg-card max-lg:p-4 max-lg:pb-6 lg:min-h-[72svh] lg:justify-center", current !== i && "lg:opacity-35")}
              >
                <div className="relative mb-5 aspect-[16/10] overflow-hidden rounded-2xl lg:hidden">
                  <Image src={step.image} alt={step.alt} fill sizes="(min-width: 1024px) 1px, 92vw" className="object-cover dark:brightness-[0.86]" />
                  <div className="absolute bottom-3 end-3 aspect-[4/3] w-[34%] overflow-hidden rounded-xl ring-2 ring-white/90 dark:ring-[#16223a]">
                    <Image src={step.detail.image} alt={step.detail.alt} fill sizes="(min-width: 1024px) 1px, 32vw" className="object-cover dark:brightness-[0.86]" />
                  </div>
                </div>
                <p aria-hidden="true" className="text-4xl font-medium tabular-nums tracking-tight text-brand-500/45 md:text-7xl dark:text-brand-300/75">{number(i)}</p>
                <h3 className="mt-3 text-2xl font-medium tracking-tight text-navy md:text-4xl">{step.title}</h3>
                <p className={cn(type.body, "mt-3 max-w-md md:text-lg")}>{step.line}</p>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {step.points.map((point) => (
                    <li key={point} className="rounded-full border border-border bg-card px-3 py-1.5 text-sm text-navy dark:border-brand-300/30 dark:bg-brand-300/10">{point}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>

          <div className="hidden lg:block">
            <div className="sticky top-0 flex h-svh flex-col justify-center pt-[72px]">
              <div className="relative h-[min(62svh,600px)] w-full overflow-hidden rounded-3xl bg-secondary shadow-[0_40px_80px_-50px_rgba(23,34,54,0.7)]">
                {qdduSteps.map((step, i) => (
                  <StepPicture key={step.id} step={step} index={i} at={at} current={current === i} reduce={reduce} />
                ))}
              </div>
              <div className="mt-5 grid grid-cols-4 gap-3">
                {qdduSteps.map((step, i) => (
                  <button
                    key={step.id}
                    type="button"
                    aria-current={current === i ? "step" : undefined}
                    onClick={() => ref.current?.children[i]?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" })}
                    className="group pb-2 text-start text-sm leading-snug text-muted-foreground transition-colors hover:text-navy aria-[current=step]:font-medium aria-[current=step]:text-navy"
                  >
                    <StepBar at={at} index={i} />
                    {step.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
