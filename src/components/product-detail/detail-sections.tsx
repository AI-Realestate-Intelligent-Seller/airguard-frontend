import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, FlaskConical } from "lucide-react";
import { AddToCart } from "@/components/cart/add-to-cart";
import { Reveal } from "@/components/motion/reveal";
import { EvidenceCard } from "@/components/products/evidence-card";
import { productLayout, type } from "@/components/products/type";
import { buttonVariants } from "@/components/ui/button";
import { evidence, ladderOrder, modelById, modelQuoteHref, salesPhone, type ModelId } from "@/data/airguard-models";
import xpChairside from "../../../public/images/site/airguard/xp-chairside.webp";
import mpChairside from "../../../public/images/site/airguard/mp-chairside.webp";
import ltChairside from "../../../public/images/site/airguard/lt-chairside.webp";
import chChairside from "../../../public/images/site/airguard/ch-chairside.webp";
import { formatUsd } from "@/lib/cart";
import { cn } from "@/lib/utils";

const wrap = "mx-auto max-w-[1400px] px-5 md:px-10 xl:px-[4vw]";

const chairside = {
  xp: {
    image: xpChairside,
    alt: "A dental clinician using AirGuard XP above a patient in a dental chair",
    title: "Chairside imaging with AirGuard XP",
    description: "Use the built-in display to magnify the working area, review images from the HD camera, and show patients an image at the chair. Export captured images to a USB thumb drive.",
    compatibility: "Ask about the attachment cuff if you plan to use XP with an existing extra-oral suction system.",
  },
  mp: {
    image: mpChairside,
    alt: "A clinician positioning AirGuard MP above a patient in a dental chair",
    title: "Adjustable lighting with AirGuard MP",
    description: "Position the guard above the working area and use the dimmable LED strips and four corner spotlights to direct light. Choose warm white, cool white, amber, or blue.",
    compatibility: "Confirm that your suction hose fits the MP attachment cuff before ordering.",
  },
  lt: {
    image: ltChairside,
    alt: "Close-up of the AirGuard LT shield fitted around an extra-oral suction hose",
    title: "Fitting AirGuard LT to an existing suction system",
    description: "The reusable curved shield slides onto a compatible extra-oral suction system. The included zip tie helps hold the shield in place.",
    compatibility: "Have your suction unit and hose details ready when you ask about fit.",
  },
  ch: {
    image: chChairside,
    alt: "AirGuard CH mounted to a dental chair beside a clinician and patient",
    title: "Mounting AirGuard CH to a dental chair",
    description: "Attach the clamp to a compatible mounting point, such as the neck of a dental chair. Use the 36-inch flexible arm to position the shield above the working area.",
    compatibility: "Measure the mounting surface before ordering. The clamp fits surfaces from 1/4 to 1 1/4 inches thick.",
  },
} as const;

export function DetailChairside({ id }: { id: ModelId }) {
  const model = modelById[id];
  const { image, alt, title, description, compatibility } = chairside[id];
  return (
    <section aria-labelledby="chairside-title" className={cn(productLayout.section, "bg-background")}>
      <div className={cn(wrap, "grid items-center gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-16")}>
        <Image
          src={image}
          alt={alt}
          sizes="(min-width: 1024px) 52vw, 92vw"
          className={cn(productLayout.card, "h-auto w-full")}
        />
        <div>
          <h2 id="chairside-title" className={type.h2}>{title}</h2>
          <p className={cn(type.body, "mt-4")}>{description}</p>
          <p className={cn(type.body, "mt-3")}>{compatibility}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href={modelQuoteHref(model.name)} className={cn(buttonVariants({ variant: "outline" }), "min-h-11 px-5")}>
              {id === "xp" ? "Request an XP quote" : `Request a quote for ${model.code}`}
            </Link>
            <Link href="/products#compare" className="inline-flex min-h-11 items-center text-sm font-medium text-brand-600 underline underline-offset-4 dark:text-brand-300">
              Compare AirGuard models
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/** The documented features. */
export function DetailFeatures({ id }: { id: ModelId }) {
  const m = modelById[id];
  return (
    <section aria-labelledby="features-title" className={cn(productLayout.section, "bg-secondary/50 dark:bg-[#111b2e]")}>
      <div className={wrap}>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          <Reveal>
            <h2 id="features-title" className={`mt-3 ${type.h2}`}>
              {m.name} features
            </h2>
          </Reveal>
          <Reveal delay={0.08} className="lg:justify-self-end">
            <p className={cn(type.body, "max-w-md")}>
              <span className="font-medium text-navy">Best for: </span>
              {m.bestFor}
            </p>
          </Reveal>
        </div>
        <ul className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {m.features.map((f, i) => (
            <li key={f.label}>
              <Reveal delay={i * 0.06} className="h-full">
                <div className={cn(productLayout.card, type.h3, "flex h-full items-center p-6")}>
                  {f.label}
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Evidence Register entries for this model. */
export function DetailResearch({ id, heading, overview }: { id: ModelId; heading: string; overview: string }) {
  const m = modelById[id];
  const sources = evidence.filter((e) => m.research.includes(e.id));
  return (
    <section id="research" aria-labelledby="research-title" className="scroll-mt-24 bg-background py-20 md:py-28">
      <div className={wrap}>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)] lg:gap-16">
          <Reveal className="lg:sticky lg:top-28 lg:self-start">
            <p className={type.eyebrow}>Evidence</p>
            <h2 id="research-title" className={`mt-3 ${type.h2}`}>
              {heading}
            </h2>
            <p className={cn(type.body, "mt-4")}>{overview}</p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              The published studies provide background on dental aerosols. Model-specific clinical performance requires separate testing.
            </p>
          </Reveal>
          <div className="flex flex-col gap-4">
            {([
              ["documentation", "Product documentation"],
              ["literature", "Published dental research"],
            ] as const).map(([kind, groupHeading]) => (
              <div key={kind} className="grid gap-4">
                <h3 className={type.h3}>{groupHeading}</h3>
                {sources.filter((entry) => entry.kind === kind).map((entry) => (
                  <EvidenceCard key={entry.id} e={entry} heading="h4" uses={m.features.filter((feature) => feature.source === entry.id).map((feature) => feature.label)} />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** On the product page: the way into this model's scientific research, technology and CFD page. */
export function DetailResearchLink({ id }: { id: ModelId }) {
  const m = modelById[id];
  const sources = evidence.filter((e) => m.research.includes(e.id)).length;
  return (
    <section aria-labelledby="research-link-title" className="bg-background py-16 md:py-20">
      <div className={wrap}>
        <Reveal>
          <Link
            href={`/scientific-research/${id}`}
            className="group grid gap-6 rounded-3xl border border-border bg-card p-6 transition-[border-color,box-shadow] duration-500 hover:border-brand-400 hover:shadow-[0_24px_40px_-28px_rgba(23,34,54,0.45)] md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-center md:p-8"
          >
            <span className="grid size-12 place-items-center rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-300">
              <FlaskConical className="size-6" aria-hidden="true" />
            </span>
            <span>
              <span className={type.eyebrow}>{m.name}</span>
              <span id="research-link-title" className={`mt-2 block ${type.h3} md:text-2xl`}>
                Scientific research
              </span>
              <span className="mt-1 block text-sm text-muted-foreground">
                {sources} {sources === 1 ? "source" : "sources"}, including published dental research
              </span>
            </span>
            <span className="inline-flex items-center gap-2 text-sm font-medium text-navy group-hover:text-brand-600 dark:group-hover:text-brand-300">
              View research
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

/** Where this model sits in the four-model range, linking to the others. */
export function DetailRange({ id }: { id: ModelId }) {
  return (
    <section aria-labelledby="range-title" className="border-t border-border bg-background py-20 md:py-24">
      <div className={wrap}>
        <Reveal>
          <p className={type.eyebrow}>The AirGuard range</p>
          <h2 id="range-title" className={`mt-3 ${type.h2}`}>
            Four models
          </h2>
        </Reveal>
        <ol className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {ladderOrder.map((mid, i) => {
            const m = modelById[mid];
            const current = mid === id;
            return (
              <li key={mid}>
                <Reveal delay={i * 0.06} className="h-full">
                  <Link
                    href={`/products/${mid}`}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "group flex h-full flex-col rounded-2xl border p-4 transition-[border-color,box-shadow] duration-500 md:p-5",
                      current ? "border-brand-500 shadow-[0_0_0_4px_rgba(64,103,177,0.12)]" : "border-border hover:border-navy/30"
                    )}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-muted-foreground">{m.code}</span>
                      {current ? (
                        <span className="rounded-full bg-brand-500 px-2 py-0.5 font-medium text-white">Viewing</span>
                      ) : (
                        <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-navy" aria-hidden="true" />
                      )}
                    </div>
                    <div className="relative my-4 aspect-[16/10]">
                      <Image src={m.image} alt="" fill sizes="(min-width: 1024px) 22vw, 45vw" className="object-contain transition-transform duration-700 group-hover:scale-105" />
                    </div>
                    <span className="text-base font-medium tracking-tight text-navy">{m.name}</span>
                    <span className="text-sm text-muted-foreground">{m.role}</span>
                  </Link>
                </Reveal>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/** Closing: price and the route to sales. */
export function DetailClosing({ id }: { id: ModelId }) {
  const m = modelById[id];
  return (
    <section aria-labelledby="closing-title" className="relative overflow-hidden py-20 text-navy [background:var(--home-bg)] md:py-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(45%_70%_at_85%_30%,rgba(64,103,177,0.14),transparent_75%)]" />
      <div className={cn(wrap, "relative grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-end")}>
        <Reveal>
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-brand-500">{m.name}</p>
          <h2 id="closing-title" className="mt-3 text-3xl font-medium tracking-tight md:text-5xl">
            Ready to Order?
          </h2>
          <p className="mt-3 text-base leading-relaxed text-navy/70">
            Ask our sales team about pricing, a demo, or compatibility with your setup.
          </p>
          <a href={salesPhone.href} className="mt-4 inline-block text-navy underline underline-offset-4 hover:text-brand-500">
            Call {salesPhone.label}
          </a>
        </Reveal>
        <Reveal delay={0.1} className="rounded-3xl border border-navy/10 bg-white/70 p-6 shadow-[0_18px_40px_-30px_rgba(23,34,54,0.4)] backdrop-blur md:p-8">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium uppercase tracking-[0.08em] text-navy/50">Price</span>
            <span className="text-2xl font-medium tabular-nums">
              {m.price === null ? <span className="text-base font-normal text-navy/60">On request</span> : formatUsd(m.price)}
            </span>
          </div>
          {m.price === null ? (
            <Link href={modelQuoteHref(m.name)} className={cn(buttonVariants(), "mt-5 h-12 w-full")}>
              Request a quote
            </Link>
          ) : (
            <AddToCart id={id} className="mt-5 w-full" />
          )}
        </Reveal>
      </div>
    </section>
  );
}

