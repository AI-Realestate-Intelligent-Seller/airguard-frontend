"use client";
import type { EditionId } from "@/data/king-hydrogen";
import { writeModel } from "@/components/products/stage-address";

export const STAGE_ID = "king-hydrogen-stage";

/** For links to an edition's 3D view: open it in the stage on a plain click, and leave new-tab clicks alone. */
export const open3dClick = (id: EditionId) => (e: React.MouseEvent) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  writeModel("king-hydrogen", id, true);
  const stage = document.getElementById(STAGE_ID);
  if (!stage) return;
  const { top, bottom } = stage.getBoundingClientRect();
  if (top >= 0 && bottom <= window.innerHeight) return;
  // On phones the stage grows as its 3D view opens: the browser must not shift the page to make up for it on the way.
  const page = document.documentElement;
  page.style.overflowAnchor = "none";
  window.setTimeout(() => page.style.removeProperty("overflow-anchor"), 1500);
  stage.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
};
