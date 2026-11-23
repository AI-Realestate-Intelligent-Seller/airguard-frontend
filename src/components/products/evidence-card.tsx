import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { AirGuardModel, evidence } from "@/data/airguard-models";
import { productLayout, type } from "@/components/products/type";
import { cn } from "@/lib/utils";

type Evidence = (typeof evidence)[number];

/** One Evidence Register entry: what it supports, what it does not prove, and the source link. */
export function EvidenceCard({ e, uses, models, heading: Heading = "h3" }: { e: Evidence; uses?: string[]; models?: AirGuardModel[]; heading?: "h3" | "h4" }) {
  return (
    <article
      id={e.id}
      className={cn(productLayout.card, "scroll-mt-32 p-6 target:border-brand-500 target:shadow-[0_0_0_4px_rgba(64,103,177,0.15)] md:p-8")}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className={type.label}>
          {e.type}
        </p>
        <a href={e.url} aria-label={`Open source: ${e.source}`} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline dark:text-brand-300">
          {e.kind === "literature" ? "Read the study" : "Read the documentation"}
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </a>
      </div>
      <Heading className={`mt-2 ${type.h3}`}>{e.source}</Heading>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{e.finding}</p>
      <dl className="mt-5 grid gap-5 md:grid-cols-2">
        <div>
          <dt className="text-sm font-medium text-navy">Supports</dt>
          <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{e.supports}</dd>
        </div>
        <div>
          <dt className="text-sm font-medium text-navy">Does not prove</dt>
          <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{e.notProven}</dd>
        </div>
      </dl>
      {uses && uses.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-1.5 border-t border-border pt-5">
          {uses.map((u) => (
            <li key={u} className="rounded-md bg-secondary px-2.5 py-1 text-xs text-navy/80 dark:bg-white/10">
              {u}
            </li>
          ))}
        </ul>
      )}
      {models && models.length > 0 && (
        <div className="mt-5 border-t border-border pt-4">
          <p className="text-sm font-medium text-navy">{e.kind === "literature" ? "Background reading for these models" : "Related products"}</p>
          <ul className="mt-2 flex flex-wrap gap-x-5">
            {models.map((model) => (
              <li key={model.id}>
                <Link href={`/products/${model.id}`} className="inline-flex min-h-11 items-center text-sm text-brand-600 underline underline-offset-4 dark:text-brand-300">
                  {model.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
