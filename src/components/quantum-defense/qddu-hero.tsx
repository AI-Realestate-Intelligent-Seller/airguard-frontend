"use client";

import { useRef, useState, Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { QdduViewer } from "./qddu-viewer";
import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";
import { ChevronRight, Play } from "lucide-react";
import { qddu, qdduModels, qdduQuoteHref } from "@/data/quantum-defense";
import { type } from "@/components/products/type";
import { buttonVariants } from "@/components/ui/button";
import { formatUsd } from "@/lib/cart";
import { cn } from "@/lib/utils";
import { useMotionPreference } from "@/hooks/use-motion-preference";
import { EASE } from "@/lib/motion";

function ModelFromUrl({ select }: { select: (electric: boolean) => void }) {
  const model = useSearchParams().get("variant");
  useEffect(() => select(model === "electric-field"), [model, select]);
  return null;
}

/** The field between the two poles, drawn in once behind the unit. */
function FieldLines({ reduce }: { reduce: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 800 460" className="pointer-events-none absolute inset-x-0 top-0 max-lg:hidden h-[var(--stage-height)] w-full text-brand-500/35 dark:text-brand-300/30">
      {[60, 105, 150, 195].flatMap((r, i) =>
        [-1, 1].map((side) => (
          <motion.path
            key={r * side}
            d={`M${250 - r * 0.5} 240C${250 - r * 0.5} ${240 + side * r * 1.35} ${550 + r * 0.5} ${240 + side * r * 1.35} ${550 + r * 0.5} 240`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            initial={reduce ? false : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 - i * 0.2 }}
            transition={{ duration: 2.2, delay: 0.5 + i * 0.16, ease: EASE }}
          />
        ))
      )}
    </svg>
  );
}

const LINES = ["Quantum Dot", "Defense Unit"];

export function QdduHero() {
  const reduce = useMotionPreference();
  const ref = useRef<HTMLElement>(null);

  const [electric, setElectric] = useState(false);
  const selected = qdduModels[electric ? 1 : 0];
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, -100]);
  const textOpacity = useTransform(scrollYProgress, [0.55, 1], [1, 0]);
  const stageScale = useTransform(scrollYProgress, [0, 1], [1, 0.9]);

  return (
    <section
      ref={ref}
      id="qddu"
      aria-labelledby="qddu-title"
      className="qddu-page relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-[#f3f6fb] text-navy dark:bg-[#0a111f]"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(55%_50%_at_50%_40%,rgba(64,103,177,0.38),transparent_75%)] opacity-50 dark:opacity-100" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(120%_80%_at_50%_100%,rgba(255,255,255,0.9),transparent_60%)] dark:bg-[radial-gradient(120%_80%_at_50%_100%,rgba(5,9,18,0.9),transparent_60%)]" />

      {/* meta row */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2, ease: EASE }}
        className="relative z-10 mx-auto flex w-full max-w-[1400px] items-center justify-between gap-4 px-5 pt-[92px] text-xs md:px-10 xl:px-[4vw] md:pt-[128px]"
      >
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-navy/75">
          <Link href="/products" className="inline-flex min-h-[44px] items-center hover:text-navy">
            Products
          </Link>
          <ChevronRight className="size-3.5" aria-hidden="true" />
          <span aria-current="page" className="text-navy/90">
            {qddu.name}
          </span>
        </nav>
        <p className="font-medium uppercase tracking-[0.08em] text-navy/75 max-sm:hidden">{qddu.role}</p>
      </motion.div>

      <Suspense><ModelFromUrl select={setElectric} /></Suspense>
      <div className="relative z-10 mx-auto my-auto grid w-full max-w-[1400px] items-center gap-10 px-5 py-8 md:px-10 xl:px-[4vw] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-6">
      <motion.div
        style={reduce ? undefined : { y: textY, opacity: textOpacity }}
       
      >
        <h1 id="qddu-title" className="text-[clamp(2.6rem,5.1vw,4.4rem)] lg:whitespace-nowrap font-medium leading-[0.98] tracking-[-0.035em]">
          {LINES.map((w, i) => (
            <span key={w} className="block overflow-hidden pb-[0.12em]">
              <motion.span
                className="block"
                initial={reduce ? false : { y: "105%" }}
                animate={{ y: "0%" }}
                transition={{ duration: 1.1, delay: 0.35 + i * 0.12, ease: EASE }}
              >
                {w}
                {i < LINES.length - 1 ? " " : null}
              </motion.span>
            </span>
          ))}
          <span className="sr-only"> ({qddu.code})</span>
        </h1>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.7, ease: EASE }}
          className="mt-6 max-w-md"
        >
          <p className={type.eyebrow}>{selected.field}</p>
          <p className={cn(type.body, "mt-2")}>{electric ? "This concept shows the electric-field model using the photographed QDDU housing. Final controls and specifications may differ." : "Turn the knob to adjust the space between the two magnet housings up to 185 mm. A push-button activates the electromagnetic pulse (EMP)."}</p>
          <div className="mt-6 flex items-baseline justify-between border-t border-navy/15 pt-4">
            <span className="text-xs font-medium uppercase tracking-[0.08em] text-navy/75">Price</span>
            <span className="text-xl font-medium tabular-nums">
              {qddu.price === null ? <span className="text-sm font-normal text-navy/75">On request</span> : formatUsd(qddu.price)}
            </span>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href={qdduQuoteHref(selected.name)} className={cn(buttonVariants(), "h-12 flex-1 whitespace-nowrap px-5")}>
              Request a quote
            </Link>
            <a href="#models" className={cn(buttonVariants({ variant: "outline" }), "h-12 whitespace-nowrap px-5 max-sm:flex-1")}>
              Compare models
            </a>
          </div>
        </motion.div>
      </motion.div>
      <motion.div style={reduce ? undefined : { scale: stageScale }} className="relative [--stage-height:54svh]">
        {/* dark mode: a light behind the unit, which is black itself */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-[8%] hidden h-[clamp(300px,var(--stage-height),660px)] bg-[radial-gradient(50%_50%_at_50%_50%,rgba(122,156,222,0.55),rgba(64,103,177,0.22)_55%,transparent)] dark:block" />
        <FieldLines reduce={reduce} />
        <QdduViewer electric={electric} />
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 sm:gap-6">
          <div role="group" aria-label="QDDU model" className="flex rounded-full border border-navy/10 bg-card p-1 shadow-sm">
            {qdduModels.map((m) => (
              <button key={m.id} type="button" aria-pressed={m === selected}
                onClick={() => {
                  const url = new URL(window.location.href);
                  url.searchParams.set("variant", m.id);
                  window.history.replaceState(null, "", url);
                  setElectric(m.id === "electric-field");
                }}
                className="min-h-[44px] rounded-full px-5 text-sm font-medium aria-pressed:bg-brand-500 aria-pressed:text-white">
                {m.shown ? "EMP" : "Electric field"}
              </button>
            ))}
          </div>
          <a href="#promo" className="flex min-h-[44px] items-center gap-2 px-2 text-sm font-medium hover:underline">
            <Play size={14} className="fill-current" /> Watch promo · 1:23
          </a>
        </div>
      </motion.div>
      </div>
    </section>
  );
}
