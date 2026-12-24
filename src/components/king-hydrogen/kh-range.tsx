"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Rotate3D } from "lucide-react";
import { Section } from "@/components/layout/section";
import { EDITIONS, editionHref, enquireHref } from "@/data/king-hydrogen";
import { productsMenu } from "@/data/products-menu";
import { cn } from "@/lib/utils";
import { open3dClick } from "./use-edition";

const photos = productsMenu.find((c) => c.id === "king-hydrogen")!.items;

/** Every edition side by side, under the 3D stage: its photo, what it has, and the way back to its model. */
export function KingHydrogenRange() {
  return (
    <Section id="king-hydrogen-range" theme="light" aria-labelledby="king-hydrogen-range-title" className="[background:var(--home-surface)] py-16 md:py-24">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <h2 id="king-hydrogen-range-title" className="text-3xl font-medium tracking-tight text-navy md:text-5xl">
          Choose your King Hydrogen
        </h2>
        <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-muted-foreground">
          See what sets each edition apart, then open it in 3D to look closer.
        </p>
        <ul className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-6">
          {EDITIONS.map((e, i) => {
            const photo = photos.find((p) => p.name === e.name)!.image!;
            return (
              <li
                key={e.id}
                className={cn("flex flex-col overflow-hidden rounded-3xl border border-border bg-card", i < 2 ? "xl:col-span-3" : "xl:col-span-2", i === 4 && "md:max-xl:col-span-2")}
              >
                <div className="relative aspect-[4/3] bg-[#fff]">
                  <Image
                    src={photo}
                    alt={e.name}
                    fill
                    sizes={i < 2 ? "(min-width: 1280px) 660px, (min-width: 768px) 50vw, 100vw" : "(min-width: 1280px) 440px, (min-width: 768px) 50vw, 100vw"}
                    className={photo.width > photo.height ? "object-cover" : "object-contain p-3"}
                  />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-xl font-medium text-navy">{e.name}</h3>
                  <p className="mt-1 text-sm text-brand-600 dark:text-brand-300">{e.note}</p>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{e.copy}</p>
                  <dl className="mt-5 divide-y divide-border border-y border-border">
                    {e.highlights.map((h) => (
                      <div key={h.k} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                        <dt className="font-medium text-navy">{h.k}</dt>
                        <dd className="text-end text-muted-foreground">{h.v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-auto flex flex-wrap gap-2 pt-6">
                    <Link
                      href={editionHref(e.id, true)}
                      scroll={false}
                      onClick={open3dClick(e.id)}
                      aria-label={`View ${e.name} in 3D`}
                      className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-500 px-5 text-sm font-medium text-white hover:bg-brand-600"
                    >
                      <Rotate3D className="size-4" aria-hidden="true" />
                      <span>View in 3D</span>
                    </Link>
                    <Link
                      href={enquireHref(e.name)}
                      aria-label={`Enquire about the ${e.short}`}
                      className="inline-flex h-11 items-center gap-2 rounded-full border border-navy/20 px-5 text-sm font-medium text-navy hover:border-brand-500 hover:text-brand-500"
                    >
                      <span>Enquire</span>
                      <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}
