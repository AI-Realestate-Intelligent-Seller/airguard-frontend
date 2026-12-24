"use client";

import { useState } from "react";
import Image from "next/image";
import { Atom, Cpu, Droplets } from "lucide-react";
import { productLayout, type } from "@/components/products/type";
import { qdduApplications } from "@/data/quantum-defense";
import { cn } from "@/lib/utils";
import { Rise } from "./qddu-effects";

const ICONS = { water: Droplets, nanomaterials: Atom, electronics: Cpu } as const;

/** What we want to find out: three photo panels. On wide screens one is open and the others wait beside it. */
export function QdduApplications() {
  const [open, setOpen] = useState(0);
  return (
    <section id="applications" aria-labelledby="applications-title" className={cn(productLayout.section, "scroll-mt-20 bg-secondary/50 dark:bg-[var(--qddu-band)]")}>
      <div className="mx-auto max-w-[1400px] px-5 md:px-10 xl:px-[4vw]">
        <p className={type.eyebrow}>Applications</p>
        <h2 id="applications-title" className={cn(type.h2, "mt-3 lg:text-5xl")}>
          <Rise>What we want to test</Rise>
        </h2>
        <ul className="mt-8 grid gap-4 md:mt-12 lg:flex lg:h-[560px]">
          {qdduApplications.map((a, i) => {
            const Icon = ICONS[a.id as keyof typeof ICONS] ?? Atom;
            const on = open === i;
            return (
              <li
                key={a.id}
                onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)}
                className={cn("group relative isolate flex min-h-[420px] min-w-0 basis-0 flex-col justify-end overflow-hidden rounded-3xl bg-[#0b1526] text-white transition-[flex-grow] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:min-h-0", on ? "lg:grow-[2.6]" : "lg:grow")}
              >
                <Image src={a.image} alt={a.alt} fill sizes="(min-width: 1024px) 56vw, 92vw" className="-z-20 object-cover" />
                <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,#08101f_12%,rgb(8_16_31/0.82)_44%,rgb(8_16_31/0.12)_88%)]" />
                <div className="p-6 md:p-8">
                  <span aria-hidden="true" className="grid size-12 place-items-center rounded-2xl bg-[#fff]/15 text-white ring-1 ring-inset ring-white/25">
                    <Icon className="size-6" />
                  </span>
                  <h3 className="mt-4 text-2xl font-medium tracking-tight">
                    {/* the whole panel is the button on wide screens; on small ones everything is open already */}
                    <button type="button" aria-expanded={on} aria-controls={`app-${a.id}`} onClick={() => setOpen(i)} onFocus={() => setOpen(i)} className="hidden text-start outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:outline-3 focus-visible:after:-outline-offset-4 focus-visible:after:outline-white lg:block">
                      {a.title}
                    </button>
                    <span className="lg:hidden">{a.title}</span>
                  </h3>
                  <div id={`app-${a.id}`} className={cn("grid transition-[grid-template-rows,opacity,visibility] duration-500 motion-reduce:transition-none lg:w-[min(38vw,520px)]", on ? "lg:visible lg:grid-rows-[1fr] lg:opacity-100 lg:delay-150" : "lg:invisible lg:grid-rows-[0fr] lg:opacity-0")}>
                    <div className="overflow-hidden">
                      <p className="pt-3 text-base leading-relaxed text-white/85">{a.line}</p>
                      <p className="mt-3 text-xs text-white/75">Source: {a.source}</p>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
