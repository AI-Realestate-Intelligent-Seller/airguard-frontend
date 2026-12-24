import { Minus, Plus, RotateCcw } from "lucide-react";

/** The controls the 3D views on the products page's stage share. */
export const chip =
  "inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-medium text-navy transition-colors hover:bg-brand-500/10 aria-pressed:bg-brand-500 aria-pressed:text-white focus-visible:outline-2 focus-visible:outline-brand-400 lg:min-h-10";
const round = "grid size-11 place-items-center rounded-full text-navy hover:bg-brand-500/10 hover:text-brand-500 focus-visible:outline-2 focus-visible:outline-brand-400";

/** Sits under the stage's Close button. */
export function ZoomButtons({ onZoom, onReset }: { onZoom: (factor: number) => void; onReset: () => void }) {
  return (
    <div className="absolute right-3 top-[68px] flex flex-col rounded-full border border-border bg-card/90 md:right-5 md:top-[76px]">
      <button type="button" aria-label="Zoom in" className={round} onClick={() => onZoom(0.78)}>
        <Plus className="size-4" aria-hidden="true" />
      </button>
      <button type="button" aria-label="Zoom out" className={round} onClick={() => onZoom(1.28)}>
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <button type="button" aria-label="Reset 3D view" className={round} onClick={onReset}>
        <RotateCcw className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
