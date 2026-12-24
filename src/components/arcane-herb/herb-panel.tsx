"use client";

import { motion } from "motion/react";
import { type } from "@/components/products/type";
import { useMotionPreference } from "@/hooks/use-motion-preference";
import type { RingBlend } from "@/data/arcane-herb-ring";
import { EASE } from "@/lib/motion";

/** The side panel for the Arcane Herb blend at the front of the ring: what its own label says. */
export function HerbPanel({ blend }: { blend: RingBlend }) {
  const reduce = useMotionPreference();
  const rise = (i: number) =>
    reduce
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.2 } }
      : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: 0.06 * i, ease: EASE } };
  return (
    <motion.div exit={{ opacity: 0, y: -8, transition: { duration: 0.25 } }} className="flex flex-col">
      <motion.p {...rise(0)} className={type.eyebrow}>Herbal blend · 7 sachets</motion.p>
      <motion.h2 {...rise(1)} className="mt-2 text-2xl font-medium tracking-tight text-navy md:text-3xl">{blend.name}</motion.h2>
      <motion.p {...rise(2)} className="mt-2 text-sm leading-relaxed text-muted-foreground">
        An Arcane Herb botanical tea blend inspired by traditional Chinese formulas, in seven resealable sachets for steeping.
      </motion.p>
      <motion.h3 {...rise(3)} className="mt-5 border-t border-border pt-4 text-sm font-medium text-navy">Herbs in this blend</motion.h3>
      {/* as printed on the pack, so in English in every language */}
      <motion.ul {...rise(4)} lang="en" dir="ltr" className="mt-3 flex flex-wrap gap-1.5">
        {blend.herbs.map((herb) => (
          <li key={herb} className="rounded-full border border-border px-2.5 py-1 text-xs text-navy">{herb}</li>
        ))}
      </motion.ul>
      <motion.h3 {...rise(5)} className="mt-5 border-t border-border pt-4 text-sm font-medium text-navy">How to prepare it</motion.h3>
      <motion.p {...rise(6)} className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
        Steep one sachet in 12 oz (350 ml) of hot water for 30 minutes.
      </motion.p>
      <motion.p {...rise(7)} className="mt-5 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
        These statements have not been evaluated by the Food and Drug Administration. This product is not intended to diagnose, treat, cure, or prevent any disease.
      </motion.p>
    </motion.div>
  );
}
