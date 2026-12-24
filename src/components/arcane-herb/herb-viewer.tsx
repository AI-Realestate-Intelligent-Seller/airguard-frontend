"use client";

import { useEffect, useRef, useState } from "react";
import { Rotate3D } from "lucide-react";
import { ModelSkeleton } from "@/components/three/model-skeleton";
import { ZoomButtons, chip } from "@/components/products/viewer-controls";
import type { PackView, mountTeaPack } from "@/components/three/tea-pack-scene";
import type { RingBlend } from "@/data/arcane-herb-ring";
import { cn } from "@/lib/utils";

const VIEWS: [id: PackView, name: string][] = [["full", "Full view"], ["label", "Label"], ["herbs", "Herbs in this blend"], ["seal", "Resealable top"]];

/** An Arcane Herb pack in 3D, filling its positioned parent (the products page's stage). */
export function HerbViewer({ blend }: { blend: RingBlend }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof mountTeaPack>>(undefined);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [view, setView] = useState<PackView | null>("full");
  const [turning, setTurning] = useState(false);
  const ready = state === "ready";
  const label = blend.image.src;

  useEffect(
    () => () => {
      scene.current?.dispose();
      scene.current = undefined;
    },
    []
  );
  useEffect(() => {
    let active = true;
    import("@/components/three/tea-pack-scene")
      .then(async ({ mountTeaPack }) => {
        if (!active || !canvas.current) return;
        scene.current ??= mountTeaPack(canvas.current, {
          still: matchMedia("(prefers-reduced-motion: reduce)").matches,
          onManual: () => {
            setView(null);
            setTurning(false);
          },
        });
        const shown = await scene.current.show(label);
        if (!active || !shown) return;
        setView("full");
        setTurning(false);
        setState("ready");
      })
      .catch((error) => {
        if (!active) return;
        console.error("Arcane Herb 3D view unavailable", error);
        setState("failed");
      });
    return () => {
      active = false;
    };
  }, [label]);

  function focus(name: PackView) {
    scene.current?.focus(name);
    setTurning(false);
    setView(name);
  }

  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="relative min-h-0 flex-1">
        {!ready && <ModelSkeleton failed={state === "failed"} />}
        <canvas
          ref={canvas}
          role="img"
          aria-label="3D model of the selected Arcane Herb pack. Drag or use the arrow keys to turn it."
          tabIndex={ready ? 0 : -1}
          className={cn("relative size-full cursor-grab outline-none [mask-image:linear-gradient(transparent,#000_7%,#000_93%,transparent)] focus-visible:shadow-[inset_0_0_0_2px_var(--brand-400)] active:cursor-grabbing", !ready && "pointer-events-none opacity-0")}
          onKeyDown={(e) => {
            const move = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key];
            if (!move) return;
            e.preventDefault();
            scene.current?.rotate(move[0], move[1]);
          }}
        />
        {ready && (
          <ZoomButtons
            onZoom={(factor) => {
              scene.current?.zoom(factor);
              setView(null);
            }}
            onReset={() => focus("full")}
          />
        )}
      </div>
      <div className={cn("flex flex-col items-center gap-2 px-3 pb-3 pt-2 lg:flex-row lg:flex-wrap lg:justify-center", !ready && "invisible")}>
        <div role="group" aria-label="Camera view" className="flex max-w-full gap-0.5 overflow-x-auto rounded-full border border-border bg-card p-1 [scrollbar-width:none]">
          {VIEWS.map(([name, text]) => (
            <button type="button" key={name} className={chip} aria-pressed={view === name} onClick={() => focus(name)}>
              {text}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={cn(chip, "border border-border bg-card aria-pressed:border-brand-500")}
          aria-pressed={turning}
          onClick={() => {
            scene.current?.turn(!turning);
            setTurning(!turning);
            setView(null);
          }}
        >
          <Rotate3D className="size-4" aria-hidden="true" />
          <span>Auto turn</span>
        </button>
      </div>
    </div>
  );
}
