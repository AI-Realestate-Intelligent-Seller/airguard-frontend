"use client";
import type { BrandId } from "@/data/products-menu";

/*
 * The products page's address says which model stands at the front of the ring (`edition`, `blend`)
 * and `view=3d` while it is open in 3D, so both can be linked to.
 */
export const MODEL_PARAM: Partial<Record<BrandId, string>> = { "king-hydrogen": "edition", "arcane-herb": "blend" };

/** Keeps the model in the address, without loading anything. */
export function writeModel(brand: BrandId, id: string | null, in3d = false) {
  const param = MODEL_PARAM[brand];
  if (!param) return;
  const href = `/products?brand=${brand}${id ? `&${param}=${id}${in3d ? "&view=3d" : ""}` : ""}`;
  if (window.location.pathname + window.location.search !== href) window.history.replaceState(null, "", href);
}
