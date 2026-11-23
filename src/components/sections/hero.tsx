"use client";

import { useCallback, useState, type ReactNode } from "react";
import Link from "next/link";
import { motion, type MotionStyle } from "motion/react";
import { ChevronDown } from "lucide-react";
import { useMotionPreference as useReducedMotion } from "@/hooks/use-motion-preference";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useMenuOpen } from "@/hooks/use-menu-open";
import { Section } from "@/components/layout/section";
import { Container } from "@/components/layout/container";
import { AnimatedLogo } from "@/components/motion/animated-logo";
import { HeroArc } from "@/components/sections/hero-arc";
import { OUR_WORLD_TRACK_ID, OUR_WORLD_TOUR_START, OUR_WORLD_TOUR_START_PHONE } from "@/components/sections/our-world-stage";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { EASE } from "@/lib/motion";
import { useT } from "@/i18n/locale";


/** Words rise out of a blur, one after the next. */
function TitleWords({
  text,
  className,
  wordClassName,
  delay = 0,
  show = true,
}: {
  text: string;
  className?: string;
  wordClassName?: string;
  delay?: number;
  /** Holds the words back until true (the hero's cards have opened). */
  show?: boolean;
}) {
  const shouldReduceMotion = useReducedMotion();
  const isMobile = useIsMobile();
  const words = text.split(" ");
  return (
    <span className={className}>
      {words.map((w, i) => (
        <motion.span
          key={`${w}-${i}`}
          className={cn("inline-block whitespace-pre", wordClassName)}
          initial={
            shouldReduceMotion
              ? { opacity: 0 }
              : isMobile
              ? { opacity: 0, y: 14 }
              : { opacity: 0, y: 24, scale: 0.88, filter: "blur(12px)" }
          }
          animate={show ? { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" } : undefined}
          transition={{ duration: 0.6, delay: delay + i * 0.08, ease: EASE }}
        >
          {w}
          {i < words.length - 1 ? " " : ""}
        </motion.span>
      ))}
    </span>
  );
}

function FadeUp({ children, delay, className, style, show = true }: { children: ReactNode; delay: number; className?: string; style?: MotionStyle; show?: boolean }) {
  return (
    <motion.div
      className={className}
      style={style}
      initial={{ opacity: 0, y: 14 }}
      animate={show ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.6, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/*
 * The hero: the headline, a line on what AirGuard Health does and the two ways in, in front of the
 * product gallery: tall cards that gather, turn in a circle and open out into a curved arc behind
 * the words (hero-arc.tsx). A soft glow behind the words keeps them readable. One screen, no
 * pinned scroll story; the Journey simply follows it.
 */

const GLIDE_MS = 2800;
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Eased scroll to `top`; any wheel, touch or key input hands control straight back. */
function glideTo(top: number, duration = GLIDE_MS) {
  const from = window.scrollY;
  const start = performance.now();
  const root = document.documentElement;
  const prevBehavior = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto"; // the global smooth-scroll would fight each step
  let raf = 0;
  const stop = () => {
    cancelAnimationFrame(raf);
    root.style.scrollBehavior = prevBehavior;
    window.removeEventListener("wheel", stop);
    window.removeEventListener("touchstart", stop);
    window.removeEventListener("keydown", stop);
  };
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    window.scrollTo(0, from + (top - from) * easeInOutCubic(t));
    if (t < 1) raf = requestAnimationFrame(step);
    else stop();
  };
  window.addEventListener("wheel", stop, { passive: true });
  window.addEventListener("touchstart", stop, { passive: true });
  window.addEventListener("keydown", stop);
  raf = requestAnimationFrame(step);
}

/** Scroll position for a point (0–1) along a pinned track. */
function trackPoint(track: HTMLElement | null, at: number) {
  if (!track) return null;
  const trackTop = track.getBoundingClientRect().top + window.scrollY;
  return trackTop + (track.offsetHeight - window.innerHeight) * at;
}

export function Hero() {
  const t = useT();
  const shouldReduceMotion = useReducedMotion();
  const menuOpen = useMenuOpen();
  // The words wait for the cards: they appear as the arc opens, after the cards have gathered,
  // turned in a circle and one has been found (hero-arc.tsx).
  const [showText, setShowText] = useState(false);
  const reveal = useCallback(() => setShowText(true), []);

  /** "Explore Our Brands": straight to the four brand cards, all of them in and ready to open. */
  const goToCards = () => {
    const top = trackPoint(document.getElementById(OUR_WORLD_TRACK_ID), window.innerWidth >= 1024 ? OUR_WORLD_TOUR_START : OUR_WORLD_TOUR_START_PHONE);
    if (top === null) return;
    if (shouldReduceMotion) window.scrollTo({ top, behavior: "auto" });
    else glideTo(top);
  };

  return (
    <Section
      id="discover"
      aria-label="AirGuard Health"
      theme="white"
      className="isolate flex h-[100svh] min-h-[640px] flex-col justify-start overflow-hidden pt-[104px] pb-10 [--arc-y:66%] md:pt-[124px] lg:[--arc-y:61%] [@media(max-height:500px)]:min-h-[560px]"
    >
      {/* Night-sky backdrop in AirGuard navy, lit from below in brand blue. */}
      <div aria-hidden className="hero-sky absolute inset-0 -z-10">
        <div className="hero-sky-grid" />
      </div>

      {/* ── the product gallery, behind the words ── */}
      <motion.div
        className="absolute inset-x-0 bottom-0 top-[72px] z-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: menuOpen ? 0 : 1 }}
        transition={{ duration: menuOpen ? 0.2 : 0.6, ease: EASE }}
      >
        <HeroArc reducedMotion={shouldReduceMotion} paused={menuOpen} onReveal={reveal} />
      </motion.div>
      {/* a soft glow behind the words keeps them readable over the cards */}
      <div aria-hidden className="hero-text-scrim pointer-events-none absolute inset-0 z-10" />

      {/* ── copy (clicks pass through to the cards, except on its own links) ── */}
      <Container className="pointer-events-none relative z-20 flex flex-col items-center text-center [&_a]:pointer-events-auto">
        <FadeUp delay={0} show={showText}>
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white/80 py-1 pl-1 pr-3.5 shadow-[0_6px_18px_-12px_rgba(23,34,54,0.35)] backdrop-blur-md">
            <AnimatedLogo size={22} glow={false} alt="" />
            <span className="text-[11px] font-medium tracking-wide text-navy/80 sm:text-xs">
              <span className="font-semibold uppercase tracking-[0.14em] text-brand-500">AirGuard Health</span>
              <span className="mx-1.5 text-navy/30">/</span>
              <span className="uppercase tracking-[0.14em]">Innovation &amp; Wellness</span>
            </span>
          </div>
        </FadeUp>

        <h1 data-no-translate className="mt-4 max-w-[20ch] text-[clamp(2rem,9.4vw,2.4rem)] font-medium leading-[1.05] tracking-tight text-navy sm:text-5xl md:mt-5 lg:max-w-none lg:text-6xl xl:text-7xl [@media(max-height:760px)]:lg:text-6xl">
          <TitleWords text={t("Dental Protection")} delay={0.1} show={showText} />
          <br />
          <TitleWords
            text={t("& Wellness")}
            delay={0.26}
            show={showText}
            className="font-bold"
            wordClassName="bg-[linear-gradient(90deg,#4067b1_0%,#5b80c8_100%)] bg-clip-text text-transparent"
          />
        </h1>

        <FadeUp delay={0.42} show={showText}>
          <p className="mt-3 max-w-[34rem] text-sm text-muted-foreground sm:text-base md:mt-4 md:text-lg">
            AirGuard Health offers chairside aerosol guards for dental practices, plus water distillers, herbal teas, and books on health and wellbeing.
          </p>
        </FadeUp>

        <FadeUp delay={0.54} show={showText} className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:gap-3 md:mt-6">
          <a
            href="#our-world"
            onClick={(e) => {
              e.preventDefault();
              goToCards();
            }}
            className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-full px-4 text-[13px] shadow-[0_8px_28px_-8px_#4067b1] sm:px-6 sm:text-base")}
          >
            Explore Our Brands
          </a>
          <Link
            href="/contact?product=airguard#contact-form"
            className={cn(
              buttonVariants({ variant: "ghost", size: "lg" }),
              "h-11 rounded-full border border-navy/15 bg-white/70 px-4 text-[13px] text-navy sm:px-6 hover:border-brand-400 hover:bg-white hover:text-brand-500 sm:text-base"
            )}
          >
            Request a Quote
          </Link>
        </FadeUp>
      </Container>

      {/* Scroll cue: a mouse outline with a drifting wheel dot and a chevron, bobbing gently. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-2 z-20 flex justify-center">
        <motion.div
          className="flex flex-col items-center text-navy/55"
          animate={shouldReduceMotion ? undefined : { y: [0, 6, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        >
          <span className="relative block h-[26px] w-[16px] rounded-full border-[1.5px] border-current">
            <motion.span
              className="absolute left-1/2 top-[5px] block h-[5px] w-[2px] -translate-x-1/2 rounded-full bg-current"
              animate={shouldReduceMotion ? undefined : { y: [0, 6, 0], opacity: [1, 0.2, 1] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            />
          </span>
          <ChevronDown className="-mt-0.5 size-3.5" strokeWidth={2.25} />
        </motion.div>
      </div>
    </Section>
  );
}
