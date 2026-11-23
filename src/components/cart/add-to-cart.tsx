"use client";

import type React from "react";
import { Plus, ShoppingCart } from "lucide-react";
import { modelById, type ModelId } from "@/data/airguard-models";
import { flyToCart } from "@/lib/fly-to-cart";
import { cn } from "@/lib/utils";

/**
 * "Shop now": adds one AirGuard model to the cart, which slides open. `variant="icon"` is the
 * broad "+ cart" pill (used beside the model name on phones).
 */
export function AddToCart({
  id,
  className,
  onAdd,
  variant = "button",
}: {
  id: ModelId;
  className?: string;
  onAdd?: () => void;
  variant?: "button" | "icon";
}) {
  const m = modelById[id];
  const add = (e: React.MouseEvent<HTMLButtonElement>) => {
    onAdd?.();
    flyToCart({ id: `airguard-${m.id}`, name: m.name, note: m.role, price: m.price, image: m.image.src }, e.currentTarget);
  };

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={add}
        data-cta="primary"
        aria-label={`Add ${m.name} to cart`}
        title="Add to cart"
        className={cn(
          "inline-flex h-12 min-w-[104px] shrink-0 items-center justify-center gap-1 rounded-full bg-brand-500 px-5 text-white shadow-[0_12px_26px_-12px_rgba(64,103,177,0.85)] transition-colors hover:bg-brand-600 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400",
          className
        )}
      >
        <Plus className="size-4" strokeWidth={2.75} aria-hidden="true" />
        <ShoppingCart className="size-5" aria-hidden="true" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={add}
      data-cta="primary"
      className={cn(
        "magnetic-cta inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-500 px-6 text-sm font-medium text-white shadow-[0_14px_30px_-14px_rgba(64,103,177,0.8)] hover:bg-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400",
        className
      )}
    >
      <ShoppingCart className="size-4" aria-hidden="true" />
      Shop now
    </button>
  );
}
