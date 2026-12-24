"use client";

import { useRef, useState } from "react";
import { Play } from "lucide-react";
import { QDDU_PROMO } from "@/data/quantum-defense";

/** The promo film. Until it starts, the whole picture is one play button; then the browser's own controls take over. */
export function PromoPlayer() {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  const start = () => {
    const el = video.current;
    if (!el) return;
    setStarted(true);
    // The button is about to go, so keyboard focus moves to the film.
    el.focus({ preventScroll: true });
    // If the browser refuses, its own controls are showing by now.
    el.play().catch(() => {});
  };

  return (
    <div className="relative overflow-hidden rounded-3xl bg-black shadow-[0_40px_90px_-40px_rgba(0,0,0,0.9)] ring-1 ring-white/10">
      <video
        ref={video}
        controls={started}
        tabIndex={started ? 0 : -1}
        playsInline
        preload="none"
        poster={QDDU_PROMO.poster}
        aria-label="QDDU promo video"
        className="aspect-video w-full bg-black"
      >
        <source src={QDDU_PROMO.src} type="video/mp4" />
        Your browser can&apos;t play this video. <a href={QDDU_PROMO.src}>Download the QDDU promo video</a>.
      </video>
      {!started && (
        <button
          type="button"
          onClick={start}
          className="group absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-3xl bg-black/35 text-white transition-colors hover:bg-black/20 focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-white md:gap-5"
        >
          <span aria-hidden="true" className="grid size-16 place-items-center rounded-full bg-[#3569d4] shadow-[0_12px_40px_rgba(0,0,0,0.5)] ring-4 ring-white/25 transition-transform duration-300 group-hover:scale-110 motion-reduce:transform-none md:size-24">
            {/* Nudged right so the triangle looks centred. */}
            <Play className="ml-1 size-7 fill-current md:size-10" />
          </span>
          <span className="rounded-full bg-black/70 px-4 py-1.5 text-sm font-medium md:text-base">
            <span className="[@media(pointer:coarse)]:hidden">Click anywhere to start the video</span>
            <span className="hidden [@media(pointer:coarse)]:inline">Tap anywhere to start the video</span>
          </span>
        </button>
      )}
    </div>
  );
}
