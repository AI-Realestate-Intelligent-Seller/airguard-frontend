"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { BatteryCharging, Magnet, Zap } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { productLayout, type } from "@/components/products/type";
import { qddu, qdduNumbers, qdduSpecs } from "@/data/quantum-defense";
import { useMotionPreference } from "@/hooks/use-motion-preference";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { CountUp, Rise } from "./qddu-effects";

const ICONS = { lb: Magnet, V: Zap, mAh: BatteryCharging } as Record<string, typeof Magnet>;
const span = qdduNumbers.find((n) => n.unit === "mm")!;
const rest = qdduNumbers.filter((n) => n !== span);

function Figure({ n, large }: { n: (typeof qdduNumbers)[number]; large?: boolean }) {
  return (
    <dl className="flex flex-col-reverse">
      <dt className="mt-1 text-sm leading-snug text-muted-foreground">{n.label}</dt>
      <dd className="text-navy">
        {n.before && <span className="block text-sm text-muted-foreground">{n.before}</span>}
        <span className={cn("font-medium tracking-tight", large ? "text-5xl md:text-7xl" : "text-4xl md:text-5xl")}><CountUp to={n.value} /></span>
        <span className="ms-1.5 text-lg text-muted-foreground dark:text-brand-300">{n.unit}</span>
      </dd>
    </dl>
  );
}

/** The opening measured on the unit itself, the other headline figures beside it, then the full list. */
export function QdduSpecs() {
  return (
    <section id="specs" aria-labelledby="specs-title" className={cn(productLayout.section, "scroll-mt-20 bg-background")}>
      <div className="mx-auto max-w-[1400px] px-5 md:px-10 xl:px-[4vw]">
        <p className={type.eyebrow}>{qddu.name}</p>
        <h2 id="specs-title" className={cn(type.h2, "mt-3 lg:text-5xl")}>
          <Rise>Specifications</Rise>
        </h2>
        <div className="mt-8 grid gap-4 md:mt-12 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
          <Reveal className="relative overflow-hidden rounded-3xl border border-border bg-[radial-gradient(70%_80%_at_62%_45%,#ffffff,#d5e1f7)] p-6 md:p-9 dark:bg-[radial-gradient(70%_80%_at_62%_45%,#6f97df,#1b3263)]">
            <div className="relative z-10 [--muted-foreground:#41557a] dark:[--muted-foreground:#e1e9f8]"><Figure n={span} large /></div>
            <MeasuredUnit />
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
            {rest.map((n, i) => {
              const Icon = ICONS[n.unit] ?? Zap;
              return (
                <Reveal key={n.label} delay={i * 0.08} className={cn(productLayout.card, "qddu-card flex items-center justify-between gap-4 rounded-3xl p-6 sm:max-lg:flex-col-reverse sm:max-lg:items-start lg:px-8")}>
                  <Figure n={n} />
                  <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-500/10 text-brand-600 dark:bg-brand-300/15 dark:text-brand-300">
                    <Icon className="size-7" />
                  </span>
                </Reveal>
              );
            })}
          </div>
        </div>
        <dl className="mt-10 grid gap-x-16 border-b border-border md:mt-14 lg:grid-cols-2">
          {qdduSpecs.map((s) => (
            <div key={s.label} className="grid content-start gap-1 border-t border-border py-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-6">
              <dt className="text-sm font-medium text-navy">{s.label}</dt>
              <dd className="text-sm leading-relaxed text-muted-foreground">{s.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-muted-foreground">The figures are from the promo video (EMP model).</p>
      </div>
    </section>
  );
}

/** The EMP render with a dimension line drawn between the front edges of its housings. */
function MeasuredUnit() {
  const reduce = useMotionPreference();
  const line = (delay: number) => ({
    hidden: { pathLength: 0, opacity: 0 },
    shown: { pathLength: 1, opacity: 1, transition: { duration: 1.2, delay, ease: EASE } },
  });
  return (
    <motion.div className="relative mx-auto mt-2 aspect-[872/680] w-full max-w-[640px] lg:me-0 lg:ltr:-mt-24" initial={reduce ? "shown" : "hidden"} whileInView="shown" viewport={{ once: true, amount: 0.5 }}>
      <Image src="/images/site/quantum-defense/emp.webp" alt="QDDU EMP model with metal push-buttons" width={872} height={630} sizes="(min-width: 1024px) 640px, 92vw" className="h-auto w-full" />
      <svg aria-hidden="true" viewBox="0 0 872 680" className="absolute inset-0 size-full text-[#1f4fae] dark:text-white">
        <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <motion.path d="M337 592V652M750 502V562" variants={line(0.2)} />
          <motion.path d="M337 632L750 542" variants={line(0.6)} />
          <motion.path d="M356 615L337 632L361 640M731 559L750 542L726 534" variants={line(1.2)} />
        </g>
      </svg>
    </motion.div>
  );
}
