"use client";

import Script from "next/script";

type KohdaPanel = { offset: (px: number) => void };

/*
 * Kohda's visitor chat: a round button in the bottom right corner. On phones the quick bar
 * (mobile-quick-bar.tsx) sits along the bottom up to about 70px, so the button is lifted above it there.
 */
const PHONE_QUERY = "(max-width: 767px)"; // the quick bar's md:hidden breakpoint
const ABOVE_QUICK_BAR = 84;
const DEFAULT_OFFSET = 20;

function placeButton() {
  const panel = (window as Window & { KohdaPanel?: KohdaPanel }).KohdaPanel;
  if (!panel) return;
  const phone = window.matchMedia(PHONE_QUERY);
  const apply = () => panel.offset(phone.matches ? ABOVE_QUICK_BAR : DEFAULT_OFFSET);
  apply();
  phone.addEventListener("change", apply);
}

export function KohdaChat() {
  return (
    <Script
      src="http://localhost:5174/kohda-panel.js"
      data-visitors="vis_0B_dxT9cxLa43R3B"
      strategy="lazyOnload"
      onLoad={placeButton}
    />
  );
}
