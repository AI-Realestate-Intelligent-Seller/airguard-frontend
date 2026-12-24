import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CircleCheck, CircleMinus, Download, FlaskConical, Plus } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { productLayout, type } from "@/components/products/type";
import { buttonVariants } from "@/components/ui/button";
import { salesPhone } from "@/data/airguard-models";
import { QDDU_PROMO, qddu, qdduEvidence, qdduFaqs, qdduPhotos, qdduQuoteHref, qdduTestingNote } from "@/data/quantum-defense";
import { formatUsd } from "@/lib/cart";
import { cn } from "@/lib/utils";
import { GrowIn, Rise } from "./qddu-effects";
import { PromoPlayer } from "./qddu-player";

/*
 * The QDDU product page below the hero, in order: models compared (qddu-compare.tsx) · goal and
 * exposure (qddu-goal.tsx) · how it works (qddu-story.tsx) · promo video · technology
 * (qddu-technology.tsx) · applications (qddu-applications.tsx) · specifications (qddu-specs.tsx) ·
 * research and sources · FAQs · closing. The parts without a file of their own are here.
 * Effects: qddu-effects.tsx. All copy lives in data/quantum-defense.ts.
 */

const wrap = "mx-auto max-w-[1400px] px-5 md:px-10 xl:px-[4vw]";

/** The owner's promo video, as wide as the page. */
export function QdduPromo() {
  return (
    <section id="promo" aria-labelledby="promo-title" className="scroll-mt-20 overflow-x-clip bg-[#0b1322] bg-[radial-gradient(60%_50%_at_50%_60%,rgb(53_105_212/0.32),transparent)] py-16 text-white dark:bg-[#050914] md:py-24">
      <div className={wrap}>
        <div className="mx-auto max-w-[1160px]">
          <div className="grid items-end gap-x-16 gap-y-4 lg:grid-cols-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.08em] text-[#86b7ff]">Promo video · {QDDU_PROMO.duration}</p>
              <h2 id="promo-title" className="mt-3 text-3xl font-medium tracking-tight md:text-5xl">
                <Rise>See QDDU in action</Rise>
              </h2>
            </div>
            <Reveal delay={0.1}>
              <p className="text-base leading-relaxed text-white/75">
                See the EMP model’s controls and a demonstration with a glass of water. The closing animation illustrates the intended effect. The video provides no water quality or safety measurements.
              </p>
            </Reveal>
          </div>
          <GrowIn className="mt-8 md:mt-12">
            <PromoPlayer />
          </GrowIn>
        </div>
      </div>
    </section>
  );
}

/** Sources, as Evidence Register cards: what each supports and what it does not prove. */
export function QdduResearch() {
  return (
    <section id="research" aria-labelledby="research-title" className="scroll-mt-20 bg-secondary/50 py-16 dark:bg-[var(--qddu-band)] md:py-24">
      <div className={wrap}>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)] lg:gap-16">
          <Reveal className="lg:sticky lg:top-28 lg:self-start">
            <p className={type.eyebrow}>Evidence</p>
            <h2 id="research-title" className={cn(type.h2, "mt-3 lg:text-5xl")}>
              Research and sources
            </h2>
            <p className={cn(type.body, "mt-4")}>
              The federally funded training module and the defense research below explain why nanomaterial exposure and nanotechnology countermeasures matter. The promo video documents the unit itself.
            </p>
            <div className="mt-5 flex gap-3 rounded-2xl border border-amber-600/35 bg-amber-500/[0.08] p-4 dark:border-amber-200/30 dark:bg-amber-200/[0.07]">
              <FlaskConical className="mt-0.5 size-5 shrink-0 text-amber-800 dark:text-amber-200" aria-hidden="true" />
              <p className="text-sm leading-relaxed text-navy/80 dark:text-navy/90">{qdduTestingNote}</p>
            </div>
          </Reveal>
          <div className="grid gap-4">
            {qdduEvidence.map((e) => (
              <article key={e.id} id={e.id} className={cn(productLayout.card, "qddu-card scroll-mt-32 rounded-3xl p-5 md:p-8")}>
                <p className={type.label}>{e.type}</p>
                <h3 className="mt-2 text-xl font-medium tracking-tight text-navy md:text-2xl">{e.source}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">{e.finding}</p>
                <dl className="mt-5 grid gap-3 md:grid-cols-2">
                  <div className="rounded-2xl bg-emerald-600/[0.08] p-4 md:p-5 dark:bg-emerald-300/[0.09]">
                    <dt className="flex items-center gap-2 text-sm font-medium text-emerald-800 dark:text-emerald-300">
                      <CircleCheck className="size-4.5" aria-hidden="true" />
                      <span>Supports</span>
                    </dt>
                    <dd className="mt-2 text-sm leading-relaxed text-navy/80">{e.supports}</dd>
                  </div>
                  <div className="rounded-2xl bg-amber-500/[0.12] p-4 md:p-5 dark:bg-amber-200/[0.09]">
                    <dt className="flex items-center gap-2 text-sm font-medium text-amber-900 dark:text-amber-200">
                      <CircleMinus className="size-4.5" aria-hidden="true" />
                      <span>Does not prove</span>
                    </dt>
                    <dd className="mt-2 text-sm leading-relaxed text-navy/80">{e.notProven}</dd>
                  </div>
                </dl>
                <a
                  href={e.url}
                  {...(e.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  {...(e.url.endsWith(".pptx") ? { download: true } : {})}
                  aria-label={`${e.cta}: ${e.source}`}
                  className={cn(buttonVariants({ variant: "outline" }), "mt-5 h-auto min-h-[44px] max-w-full gap-2 whitespace-normal px-5 py-2 text-start")}
                >
                  {e.cta}
                  {e.external ? <ArrowUpRight className="size-4" aria-hidden="true" /> : e.url.endsWith(".pptx") ? <Download className="size-4" aria-hidden="true" /> : <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />}
                </a>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function QdduFaqs() {
  return (
    <section id="faqs" aria-labelledby="qddu-faqs-title" className="scroll-mt-20 bg-background py-16 md:py-24">
      <div className={cn(wrap, "grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)] lg:gap-16")}>
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <p className={type.eyebrow}>FAQs</p>
          <h2 id="qddu-faqs-title" className={cn(type.h2, "mt-3 lg:text-5xl")}>
            Questions about QDDU
          </h2>
          <Link href={qdduQuoteHref()} className={cn(buttonVariants({ variant: "outline" }), "mt-6 min-h-[44px] px-5 max-lg:hidden")}>
            Talk to our team
          </Link>
        </Reveal>
        <div className="grid gap-3">
          {qdduFaqs.map((f, i) => (
            <details key={f.q} name="qddu-faq" open={i === 0} className={cn(productLayout.card, "qddu-faq group transition-colors open:border-brand-500/40 hover:border-brand-500/40")}>
              <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 text-base font-medium text-navy marker:hidden md:px-7 md:text-lg">
                {f.q}
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-500/10 text-brand-600 transition-[rotate,background-color,color] duration-300 group-open:rotate-45 group-open:bg-brand-500 group-open:text-white! dark:bg-brand-300/15 dark:text-brand-300 dark:group-open:bg-brand-500">
                  <Plus className="size-4.5" />
                </span>
              </summary>
              <p className={cn(type.body, "max-w-3xl px-5 pb-6 md:px-7")}>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Closing: price and the route to sales, on one bright panel. */
export function QdduClosing() {
  return (
    <section aria-labelledby="qddu-closing-title" className="bg-background pb-16 md:pb-24">
      <div className={wrap}>
        <div className="relative isolate grid overflow-hidden rounded-3xl bg-[linear-gradient(120deg,#17346e,#2c5fc4)] text-white lg:grid-cols-2 lg:items-stretch">
          <Reveal className="p-6 py-10 md:p-12 lg:py-20 lg:ps-16">
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-white/80">{qddu.name}</p>
            <h2 id="qddu-closing-title" className="mt-3 text-4xl font-medium tracking-tight md:text-6xl">
              Ready to Order?
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-white/85 md:text-lg">Ask our team about pricing, a demonstration, or which model fits your application.</p>
            <p className="mt-7 flex items-baseline gap-3">
              <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/80">Price</span>
              <span className="text-xl font-medium tabular-nums">{qddu.price === null ? "On request" : formatUsd(qddu.price)}</span>
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href={qdduQuoteHref()} className={cn(buttonVariants(), "h-12 bg-[#fff] px-8 text-[#152c54] hover:bg-[#dfe9fb]")}>
                Request a quote
              </Link>
              <a href={salesPhone.href} className="inline-flex min-h-[44px] items-center gap-1.5 underline underline-offset-4">
                Call <bdi dir="ltr">{salesPhone.label}</bdi>
              </a>
            </div>
          </Reveal>
          <div className="relative min-h-[260px] [mask-image:linear-gradient(180deg,transparent,#000_35%)] lg:-ms-24 lg:min-h-0 lg:[mask-image:linear-gradient(90deg,transparent,#000_38%)] lg:rtl:[mask-image:linear-gradient(270deg,transparent,#000_38%)]">
            <Image src={qdduPhotos.unitAngle.image} alt={qdduPhotos.unitAngle.alt} fill sizes="(min-width: 1024px) 46vw, 92vw" className="object-cover" />
          </div>
        </div>
      </div>
    </section>
  );
}
