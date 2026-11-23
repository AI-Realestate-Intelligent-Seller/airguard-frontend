import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { airguardModels, evidence } from "@/data/airguard-models";
import { EvidenceCard } from "@/components/products/evidence-card";
import { productLayout, type } from "@/components/products/type";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const title = "Dental Aerosol Research & Airflow Studies | AirGuard Health";
const description = "Read published studies on dental aerosols and splatter, explore AirGuard airflow simulations, and find product documentation for XP, MP, LT, and CH.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { type: "website", title, description, siteName: "AirGuard Health" },
  twitter: { card: "summary", title, description },
};

const modelTopics = {
  xp: "Airflow simulations, camera, and magnification",
  mp: "Airflow simulations and LED lighting",
  lt: "Airflow simulations and extra-oral suction",
  ch: "Chair-mounted shield and clamp design",
} as const;

const sourceSections = [
  {
    kind: "literature",
    heading: "Published studies on dental aerosols and splatter",
    introduction: "These papers explain how researchers measure dental spray, trace its sources, and study how it spreads.",
  },
  {
    kind: "documentation",
    heading: "AirGuard product documentation",
    introduction: "Use these manufacturer references to check model features, operating details, and support information.",
  },
] as const;

/*
 * Research & sources: the AirGuard entries of the Phase 1 Evidence Register, one card each,
 * anchored (#e-001…) so product features can link straight to their source.
 */
export default function Page() {
  return (
    <section className="bg-background pb-24 pt-[140px] md:pt-[180px]">
      <Container className="max-w-[1100px]">
        <p className={type.eyebrow}>AirGuard</p>
        <h1 className={`mt-3 ${type.h1}`}>Dental aerosol research</h1>
        <p className={cn(type.body, "mt-4 max-w-2xl")}>
          Read published research on dental aerosols and splatter, then explore AirGuard product documentation and airflow simulations. The publications provide background for all four models. Clinical performance for an individual model requires separate testing.
        </p>
        <nav aria-label="Research page sections" className="mt-5 flex flex-wrap gap-x-5">
          <a href="#research-by-model" className="inline-flex min-h-11 items-center font-medium text-brand-600 underline underline-offset-4 dark:text-brand-300">Research by model</a>
          <a href="#literature" className="inline-flex min-h-11 items-center font-medium text-brand-600 underline underline-offset-4 dark:text-brand-300">Published studies</a>
          <a href="#documentation" className="inline-flex min-h-11 items-center font-medium text-brand-600 underline underline-offset-4 dark:text-brand-300">Product documentation</a>
        </nav>

        <section aria-labelledby="research-by-model" className="mt-10">
          <h2 id="research-by-model" className={cn(type.h2, "scroll-mt-28")}>Research by model</h2>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {airguardModels.map((model) => (
              <li key={model.id}>
                <Link href={`/scientific-research/${model.id}`} className={cn(productLayout.card, "block h-full min-h-11 p-4 font-medium text-navy hover:border-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500")}>
                  {model.name}
                  <span className="mt-1 block text-sm font-normal text-muted-foreground">{modelTopics[model.id]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {sourceSections.map(({ kind, heading, introduction }) => (
          <section key={kind} aria-labelledby={kind} className="mt-12">
            <h2 id={kind} className={cn(type.h2, "scroll-mt-28")}>{heading}</h2>
            <p className={cn(type.body, "mt-3 max-w-2xl")}>{introduction}</p>
            <ul className="mt-5 grid gap-4">
              {evidence.filter((entry) => entry.kind === kind).map((entry) => (
                <li key={entry.id}>
                  <EvidenceCard e={entry} models={airguardModels.filter((model) => model.research.includes(entry.id))} />
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section aria-labelledby="research-contact" className={cn(productLayout.card, "mt-12 p-6 md:p-8")}>
          <h2 id="research-contact" className={type.h2}>Questions about choosing an AirGuard model?</h2>
          <p className={cn(type.body, "mt-3")}>Compare the four guards or ask about compatibility with your dental setup.</p>
          <div className="mt-5 grid gap-3 sm:flex sm:flex-wrap">
            <Link href="/products#compare" className={cn(buttonVariants(), "min-h-11 px-5")}>Compare AirGuard models</Link>
            <Link href="/contact?product=airguard#contact-form" className={cn(buttonVariants({ variant: "outline" }), "min-h-11 px-5")}>Contact AirGuard</Link>
          </div>
        </section>
      </Container>
    </section>
  );
}
