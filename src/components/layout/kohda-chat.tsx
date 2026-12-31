"use client";

import Script from "next/script";

/*
 * Kohda visitor chat: a round button in the bottom right corner. On phones the quick bar
 * (mobile-quick-bar.tsx, hidden from md up) sits at the bottom, so the button is lifted above it.
 */

// Tailwind's md breakpoint: below it the quick bar can show.
const PHONE_QUERY = "(max-width: 767px)";
// The quick bar's top edge (12px gap + 58px bar) plus a 12px gap.
const ABOVE_QUICK_BAR = 82;
// The chat's own default distance from the bottom.
const DEFAULT_OFFSET = 20;

type KohdaWindow = Window & { KohdaPanel?: { offset: (px: number) => void } };

function liftAboveQuickBar() {
  const phone = window.matchMedia(PHONE_QUERY);
  const apply = () => (window as KohdaWindow).KohdaPanel?.offset(phone.matches ? ABOVE_QUICK_BAR : DEFAULT_OFFSET);
  apply();
  phone.addEventListener("change", apply);
}

export function KohdaChat() {
  return (
    <Script
      src="https://kohda-agent.onrender.com/kohda-panel.js"
      data-visitors="vis_0B_dxT9cxLa43R3B"
      strategy="lazyOnload"
      onLoad={liftAboveQuickBar}
    />
  );
}
