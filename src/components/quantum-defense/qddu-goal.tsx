"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowDown, Download } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { productLayout } from "@/components/products/type";
import { buttonVariants } from "@/components/ui/button";
import { OSHA_MODULE_HREF, exposureRoutes, qdduMission, qdduPhotos, qdduQuoteHref } from "@/data/quantum-defense";
import { useMotionPreference } from "@/hooks/use-motion-preference";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { LitText, Rise } from "./qddu-effects";

const link = "inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-brand-600 underline underline-offset-4 dark:text-brand-300";

/** What QDDU is for: one goal, lit up by the scroll across the unit in use. Then how exposure happens. */
export function QdduMission() {
  return (
    <section id="why" aria-labelledby="why-title" className={cn(productLayout.section, "scroll-mt-20 bg-background")}>
      <div className="mx-auto max-w-[1400px] px-5 md:px-10 xl:px-[4vw]">
        <GoalPanel />
        <Exposure />
      </div>
    </section>
  );
}

function GoalPanel() {
  const reduce = useMotionPreference();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-4%", "4%"]);
  return (
    <div ref={ref} className="relative isolate overflow-hidden rounded-3xl bg-[#0b1526] text-white ring-1 ring-white/10 lg:flex lg:min-h-[min(82svh,720px)] lg:items-center">
      <div className="relative aspect-[4/3] overflow-hidden md:aspect-[16/9] lg:absolute lg:inset-y-0 lg:end-0 lg:-z-10 lg:aspect-auto lg:w-[60%]">
        <motion.div className="absolute -inset-y-[5%] inset-x-0" style={reduce ? undefined : { y }}>
          <Image src={qdduPhotos.lab.image} alt={qdduPhotos.lab.alt} fill sizes="(min-width: 1024px) 62vw, 92vw" className="object-cover object-[48%_50%] brightness-90" />
        </motion.div>
        {/* the photo melts into the panel on the side of the words */}
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(0deg,#0b1526_0%,transparent_45%)] lg:bg-[linear-gradient(90deg,#0b1526_0%,rgb(11_21_38/0.72)_26%,transparent_62%)] lg:rtl:bg-[linear-gradient(270deg,#0b1526_0%,rgb(11_21_38/0.72)_26%,transparent_62%)]" />
      </div>
      <div className="p-6 pb-9 pt-2 md:p-12 lg:w-[51%] lg:py-20 lg:ps-16">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-[#86b7ff]">{qdduMission.eyebrow}</p>
        <h2 id="why-title" className="mt-4 text-[clamp(1.7rem,2.95vw,3rem)] font-medium leading-[1.16] tracking-tight">
          <LitText>{qdduMission.goal}</LitText>
        </h2>
        <Reveal className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href={qdduQuoteHref()} className={cn(buttonVariants(), "h-12 bg-[#fff] px-6 text-[#152c54] hover:bg-[#dfe9fb]")}>
            Talk to our team
          </Link>
          <a href="#anatomy" className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium underline underline-offset-4">
            See how it works
            <ArrowDown className="size-4" aria-hidden="true" />
          </a>
        </Reveal>
      </div>
    </div>
  );
}

function Exposure() {
  return (
    <div className="mt-16 lg:mt-24">
      <h3 className="text-2xl font-medium tracking-tight text-navy md:text-4xl">
        <Rise>How nanomaterials can enter the body</Rise>
      </h3>
      <ul className="mt-8 grid gap-4 md:grid-cols-3">
        {exposureRoutes.map((r, i) => (
          <li key={r.route}>
            <Reveal delay={i * 0.1} className={cn(productLayout.card, "qddu-card flex h-full items-start gap-4 rounded-3xl p-5 md:block md:p-7")}>
              <RouteSketch route={r.route} />
              <div>
                <h4 className="text-xl font-medium tracking-tight text-navy md:mt-6 md:text-2xl">{r.route}</h4>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground md:text-base">{r.finding}</p>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
      <div className="mt-6 grid gap-x-10 gap-y-2 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Source: <em>What Workers Need to Know about Nanomaterial Toxicology</em>, a training module produced under a grant from the Occupational Safety and Health Administration, U.S. Department of Labor.
        </p>
        <div className="flex flex-wrap gap-x-5">
          <a href={OSHA_MODULE_HREF} download className={link}>
            <Download className="size-4" aria-hidden="true" />
            Download the training module (PPTX)
          </a>
          <a href="#research" className={link}>
            All sources
          </a>
        </div>
      </div>
    </div>
  );
}

/** Line sketches of the three routes, with the particles as dots. */
const SKETCH: Record<string, { lines: string[]; dots: [number, number][] }> = {
  Inhalation: {
    lines: ["M80 10V46", "M80 46C80 60 62 58 56 74", "M80 46C80 60 98 58 104 74", "M66 52C42 40 24 74 28 104C44 112 66 106 68 92C70 76 66 64 66 52", "M94 52C118 40 136 74 132 104C116 112 94 106 92 92C90 76 94 64 94 52"],
    dots: [[70, 14], [90, 22], [72, 34], [50, 82], [40, 94], [110, 82], [120, 94]],
  },
  Skin: {
    lines: ["M12 50C32 42 48 58 68 50S108 42 148 50", "M12 74C34 68 52 80 74 74S116 68 148 74", "M12 104H148"],
    dots: [[30, 28], [56, 36], [82, 24], [104, 34], [130, 26], [70, 62]],
  },
  Ingestion: {
    lines: ["M66 8V36C66 48 40 50 40 74C40 100 72 112 96 98C116 86 114 62 98 58C84 55 82 46 82 36V8", "M98 98C108 110 126 112 148 106"],
    dots: [[74, 16], [74, 32], [62, 66], [78, 82], [60, 88], [92, 74], [124, 104]],
  },
};
function RouteSketch({ route }: { route: string }) {
  const reduce = useMotionPreference();
  const s = SKETCH[route];
  if (!s) return null;
  return (
    <motion.svg
      viewBox="0 0 160 120"
      aria-hidden="true"
      className="h-auto w-18 shrink-0 min-[375px]:w-24 rounded-2xl bg-brand-500/[0.07] p-2 text-brand-500 md:w-full md:max-w-none md:p-5 md:max-lg:p-3 lg:h-44 dark:bg-brand-300/[0.07] dark:text-brand-300"
      initial={reduce ? "shown" : "hidden"}
      whileInView="shown"
      viewport={{ once: true, amount: 0.5 }}
    >
      {s.lines.map((d, i) => (
        <motion.path key={d} d={d} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" variants={{ hidden: { pathLength: 0, opacity: 0 }, shown: { pathLength: 1, opacity: 1, transition: { duration: 1.2, delay: 0.1 + i * 0.1, ease: EASE } } }} />
      ))}
      {s.dots.map(([cx, cy], i) => (
        <motion.circle key={i} cx={cx} cy={cy} r="3.2" className="fill-amber-500 dark:fill-amber-300" variants={{ hidden: { opacity: 0, y: -22 }, shown: { opacity: 1, y: 0, transition: { duration: 0.9, delay: 0.7 + i * 0.09, ease: EASE } } }} />
      ))}
    </motion.svg>
  );
}
