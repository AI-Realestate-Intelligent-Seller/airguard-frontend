"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Image, { type StaticImageData } from "next/image";
import { animate, motion, useInView, useMotionTemplate, useMotionValue, useScroll, useTransform } from "motion/react";
import { useMotionPreference } from "@/hooks/use-motion-preference";
import { useSoftProgress } from "@/hooks/use-soft-progress";
import { DUR, EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

/*
 * The QDDU page's effects. Text is never split into words or letters: the site translates whole
 * text nodes, and screen readers read whole sentences. With reduced motion everything is simply there.
 */

/** A heading that rises out of its own baseline. */
export function Rise({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useMotionPreference();
  return (
    <motion.span
      className={cn(// (room for accents above and Arabic dots below, which the clipping would cut off)
        "-mb-[0.28em] -mt-[0.25em] block overflow-hidden pb-[0.4em] pt-[0.25em]", className)}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: "-60px 0px" }}
    >
      <motion.span
        className="block"
        variants={{
          hidden: reduce ? { opacity: 0 } : { opacity: 0, y: "100%" },
          shown: { opacity: 1, y: "0%", transition: { duration: reduce ? DUR.fast : DUR.slow, delay, ease: EASE } },
        }}
      >
        {children}
      </motion.span>
    </motion.span>
  );
}

/** A statement that lights up in reading order, line after line, as it is scrolled through. */
export function LitText({ children }: { children: string }) {
  const reduce = useMotionPreference();
  const ref = useRef<HTMLSpanElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const soft = useSoftProgress(scrollYProgress);
  const lit = useTransform(soft, [0, 1], [0, 112]);
  const from = useTransform(lit, (v) => v - 12);
  const fill = useMotionTemplate`linear-gradient(var(--lit-to), currentColor ${from}%, color-mix(in srgb, currentColor 24%, transparent) ${lit}%)`;
  return (
    <span ref={ref} className="block">
      {/* inline, so one gradient runs on through every line of the sentence */}
      <motion.span
        className={reduce ? undefined : "bg-clip-text [--lit-to:90deg] [-webkit-text-fill-color:transparent] rtl:[--lit-to:270deg]"}
        style={reduce ? undefined : { backgroundImage: fill }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/** A photo that opens like a shutter, settles, then drifts slightly against the scroll. */
export function ImageReveal({ image, alt, sizes, className, delay = 0, children }: {
  image: StaticImageData;
  alt: string;
  sizes: string;
  className?: string;
  delay?: number;
  children?: ReactNode;
}) {
  const reduce = useMotionPreference();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-5%", "5%"]);
  return (
    // (watched from here: a clipped element never counts as in view)
    <motion.div ref={ref} className={cn("relative", className)} initial="hidden" whileInView="shown" viewport={{ once: true, amount: 0.25 }}>
      <motion.div
        className="absolute inset-0 overflow-hidden rounded-3xl bg-secondary"
        variants={
          reduce
            ? { hidden: { opacity: 0 }, shown: { opacity: 1 } }
            : {
                hidden: { clipPath: "inset(14% 14% 14% 14% round 24px)", opacity: 0 },
                shown: { clipPath: "inset(0% 0% 0% 0% round 24px)", opacity: 1, transition: { duration: DUR.slow, delay, ease: EASE } },
              }
        }
      >
        <motion.div className="absolute -inset-y-[6%] inset-x-0" style={reduce ? undefined : { y }}>
          <motion.div
            className="absolute inset-0"
            variants={reduce ? undefined : { hidden: { scale: 1.18 }, shown: { scale: 1, transition: { duration: 1.6, delay, ease: EASE } } }}
          >
            <Image src={image} alt={alt} fill sizes={sizes} className="object-cover dark:brightness-[0.86]" />
          </motion.div>
        </motion.div>
      </motion.div>
      {children}
    </motion.div>
  );
}

/** A number that counts up once, when it comes into view. */
export function CountUp({ to }: { to: number }) {
  const reduce = useMotionPreference();
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, margin: "-60px 0px" });
  const value = useMotionValue(to);
  const text = useTransform(value, (v) => String(v > to * 0.99 ? to : Math.round(v)));
  useEffect(() => {
    if (reduce) return value.set(to);
    if (!seen) return value.set(0);
    const run = animate(value, to, { duration: 1.6, ease: EASE });
    return () => run.stop();
  }, [reduce, seen, to, value]);
  return (
    <span ref={ref} data-no-translate className="tabular-nums">
      <span className="sr-only">{to}</span>
      <motion.span aria-hidden="true">{text}</motion.span>
    </span>
  );
}

/** The promo film grows to its full size as it scrolls in. */
export function GrowIn({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useMotionPreference();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const soft = useSoftProgress(scrollYProgress);
  const scale = useTransform(soft, [0, 1], [0.86, 1]);
  return (
    <div ref={ref} className={className}>
      <motion.div style={reduce ? undefined : { scale }}>{children}</motion.div>
    </div>
  );
}
