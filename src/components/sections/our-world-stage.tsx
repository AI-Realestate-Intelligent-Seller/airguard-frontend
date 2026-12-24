"use client";

import { useRef } from "react";
import { useScroll, useTransform } from "motion/react";
import { OurWorld } from "@/components/sections/our-world";
import { useMotionPreference as useReducedMotion } from "@/hooks/use-motion-preference";
import { useSoftProgress } from "@/hooks/use-soft-progress";
import { useIsDesktop } from "@/hooks/use-is-desktop";

/*
 * Our World's own pinned frame, after the Journey. Scroll story, in screens (svh) of scrolling
 * through the pinned track:
 *     0 – 100  (desktop) opens over the pinned Journey, which dims beneath it, as four shutters
 *              rising one after another from the pointer's side; its heading shows
 *   100 – 150  the heading holds
 *   150 – 390  the heading clears and the four cards open one by one like apertures, all closed
 *   390 – 650  then, and only then, scrolling opens each card in turn
 * Then the frame lets go and the AirGuard 3D section simply scrolls up after it.
 * Phones and tablets don't overlap the Journey: the frame simply pins as it arrives, on a shorter
 * track (200svh pinned) with no heading hold, so there is never a long stretch of empty scrolling:
 *     0 – 90   the four cards rise in one by one
 *   100 – 200  scrolling opens each card in turn
 */
const PINNED_SVH = 650; // keep in step with the track height (PINNED_SVH + 100)
const at = (svh: number) => svh / PINNED_SVH;
const OPEN = [0, at(100)] as const;
const SHOW = [at(150), at(390)] as const;
const TOUR = [at(390), at(650)] as const;
const SHOW_PHONE = [0.02, 0.45] as const;
const TOUR_PHONE = [0.5, 1] as const;

/** For the hero's "Learn More": the track's id and the point where all four cards are in. */
export const OUR_WORLD_TRACK_ID = "our-world-track";
export const OUR_WORLD_TOUR_START = TOUR[0];
export const OUR_WORLD_TOUR_START_PHONE = TOUR_PHONE[0];

export function OurWorldStage() {
  const reduceMotion = useReducedMotion();
  const pinned = useIsDesktop();
  const trackRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ["start start", "end end"] });
  const reveal = useTransform(scrollYProgress, [...OPEN], [0, 1]);
  const show = useTransform(scrollYProgress, pinned ? [...SHOW] : [...SHOW_PHONE], [0, 1]);
  const tour = useTransform(scrollYProgress, pinned ? [...TOUR] : [...TOUR_PHONE], [0, 1]);
  // Shutters and cards follow the scroll softly, so a notched mouse wheel doesn't step them.
  const revealSoft = useSoftProgress(reveal);
  const showSoft = useSoftProgress(show, 11);
  const opens = pinned && !reduceMotion;

  return (
    // Desktop: overlaps the end of the Journey's pinned track (see its cover phase) and opens over it.
    <div id={OUR_WORLD_TRACK_ID} ref={trackRef} className="relative z-30 h-[300svh] lg:-mt-[200svh] lg:h-[750svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <OurWorld opening="shutters" reveal={opens ? revealSoft : undefined} show={reduceMotion ? show : showSoft} tour={tour} />
      </div>
    </div>
  );
}
