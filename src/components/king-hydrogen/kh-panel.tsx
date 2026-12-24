"use client";

import { motion } from "motion/react";
import { type } from "@/components/products/type";
import { useMotionPreference } from "@/hooks/use-motion-preference";
import type { EDITIONS } from "@/data/king-hydrogen";
import { EASE } from "@/lib/motion";

/** The side panel for the King Hydrogen edition at the front of the ring, like an AirGuard model's. */
export function KingHydrogenPanel({ edition }: { edition: (typeof EDITIONS)[number] }) {
  const reduce = useMotionPreference();
  const rise = (i: number) =>
    reduce
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.2 } }
      : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: 0.06 * i, ease: EASE } };
  return (
    <motion.div exit={{ opacity: 0, y: -8, transition: { duration: 0.25 } }} className="flex flex-col">
      <motion.p {...rise(0)} className={type.eyebrow}>{edition.note}</motion.p>
      <motion.h2 {...rise(1)} className="mt-2 text-2xl font-medium tracking-tight text-navy md:text-3xl">{edition.name}</motion.h2>
      <motion.p {...rise(2)} className="mt-2 text-sm leading-relaxed text-muted-foreground">{edition.copy}</motion.p>
      <ul className="mt-5 border-b border-border">
        {edition.highlights.map((h, i) => (
          <motion.li key={h.k} {...rise(3 + i)} className="flex items-start gap-3 border-t border-border py-3 text-sm">
            <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-500" />
            <span>
              <span className="block font-medium text-navy">{h.k}</span>
              <span className="block text-muted-foreground">{h.v}</span>
            </span>
          </motion.li>
        ))}
      </ul>
    </motion.div>
  );
}
