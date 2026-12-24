"use client";

import { useEffect, useRef, useState } from "react";
import { Droplets, Lightbulb, Palette, Rotate3D, Waves, type LucideIcon } from "lucide-react";
import { ZoomButtons, chip } from "@/components/products/viewer-controls";
import { ModelSkeleton } from "@/components/three/model-skeleton";
import type { CabinetId, CabinetSwitch, CabinetView, mountCabinets } from "@/components/three/king-hydrogen-scene";
import { useSiteDark } from "@/hooks/use-site-dark";
import { cn } from "@/lib/utils";

type Named<K> = [id: K, name: string];

const SHARED: Named<CabinetView>[] = [["side", "Side"], ["back", "Back view"]];
const FRONT: Named<CabinetView>[] = [["hero", "Full view"], ["front", "Front"], ["crest", "Embossed logo"]];

const VIEWS: Record<CabinetId, Named<CabinetView>[]> = {
  aurora: [["hero", "Full view"], ["crest", "Embossed logo"], ["jar", "Jar and tap"], ["controls", "Controls"], ["top", "From above"], ...SHARED],
  founder: [...FRONT, ["jar", "Jar and tap"], ["controls", "Controls"], ...SHARED],
  monarch: [...FRONT, ["bay", "Speakers and light"], ["controls", "Controls"], ...SHARED],
  kingguard: [...FRONT, ["art", "Door artwork"], ["controls", "Controls"], ...SHARED],
  simplestill: [["hero", "Full view"], ["jar", "Jar and tap"], ["controls", "Switches"], ["vents", "Vents and fan"], ...SHARED],
};

const SWITCHES: Record<CabinetId, [id: CabinetSwitch, name: string, icon: LucideIcon][]> = {
  aurora: [["led", "LED light", Lightbulb], ["bubbles", "Bubbles", Droplets]],
  founder: [["water", "Water", Waves]],
  monarch: [["rgb", "RGB light", Lightbulb], ["cycle", "Color cycle", Palette]],
  simplestill: [["water", "Water", Waves]],
  kingguard: [],
};

type On = Partial<Record<CabinetSwitch, boolean>>;
/** As each cabinet first stands on the stage. */
const START: Record<CabinetId, On> = {
  aurora: { led: true, bubbles: true },
  founder: { water: false },
  monarch: { rgb: true, cycle: false },
  simplestill: { water: false },
  kingguard: {},
};

/** A King Hydrogen edition in 3D, filling its positioned parent (the products page's stage). */
export function KingHydrogenViewer({ id }: { id: CabinetId }) {
  const dark = useSiteDark();
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof mountCabinets>>(undefined);
  const [loaded, setLoaded] = useState<CabinetId | null>(null);
  const [failed, setFailed] = useState<CabinetId | null>(null);
  const [view, setView] = useState<CabinetView | null>("hero");
  const [turning, setTurning] = useState(false);
  const [on, setOn] = useState<On>({});
  const ready = loaded === id && failed !== id;

  useEffect(
    () => () => {
      scene.current?.dispose();
      scene.current = undefined;
    },
    []
  );

  useEffect(() => {
    let active = true;
    import("@/components/three/king-hydrogen-scene")
      .then(async ({ mountCabinets }) => {
        if (!active || !canvas.current) return;
        setFailed(null);
        const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
        scene.current ??= mountCabinets(canvas.current, {
          night: document.documentElement.classList.contains("dark"),
          still,
          onManual: () => {
            setView(null);
            setTurning(false);
          },
        });
        const start = still && START[id].bubbles ? { ...START[id], bubbles: false } : START[id];
        const shown = await scene.current.select(id, start);
        if (!active || !shown) return;
        setOn(start);
        setView("hero");
        setTurning(false);
        setLoaded(id);
      })
      .catch((error) => {
        if (!active) return;
        console.error("King Hydrogen model unavailable", error);
        setFailed(id);
      });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => scene.current?.night(dark), [dark]);

  function focus(name: CabinetView) {
    scene.current?.focus(name);
    setTurning(false);
    setView(name);
  }
  function flip(name: CabinetSwitch) {
    const value = !on[name];
    const next: On = { ...on, [name]: value };
    // The colour cycle needs the light, and ends with it.
    if (name === "cycle" && value) next.rgb = true;
    if (name === "rgb" && !value) next.cycle = false;
    for (const key of Object.keys(next) as CabinetSwitch[]) {
      if (next[key] === on[key]) continue;
      scene.current?.set(key, !!next[key])?.catch(() => setOn((was) => ({ ...was, [key]: false })));
    }
    setOn(next);
  }

  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="relative min-h-0 flex-1">
        {!ready && (
          <>
            {/* the same cabinet from the same camera, until the model takes its place */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-contain bg-center bg-no-repeat"
              style={{ backgroundImage: `url(/images/site/king-hydrogen/3d/${id}.webp)` }}
            />
            {failed === id ? (
              <ModelSkeleton failed className="top-auto bottom-3" />
            ) : (
              <p role="status" className="absolute inset-x-0 bottom-2 text-center text-xs text-navy/75">Loading the 3D model</p>
            )}
          </>
        )}
        <canvas
          ref={canvas}
          role="img"
          aria-label="3D model of the selected King Hydrogen edition. Drag or use the arrow keys to turn it."
          tabIndex={ready ? 0 : -1}
          // (close-ups run past the canvas: its edges fade instead of cutting them off)
          className={cn("relative size-full cursor-grab [mask-image:linear-gradient(transparent,#000_7%,#000_93%,transparent)] outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--brand-400)] active:cursor-grabbing", !ready && "pointer-events-none opacity-0")}
          onKeyDown={(e) => {
            const move = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2] }[e.key];
            if (!move) return;
            e.preventDefault();
            scene.current?.rotate(move[0], move[1]);
          }}
        />
        {ready && (
          <>
            <ZoomButtons
              onZoom={(factor) => {
                scene.current?.zoom(factor);
                setView(null);
              }}
              onReset={() => focus("hero")}
            />
            {view === "hero" && (
              <p className="pointer-events-none absolute inset-x-0 bottom-1 flex items-center justify-center gap-1.5 text-xs text-navy/75">
                <Rotate3D className="size-4" aria-hidden="true" />
                <span>Drag to turn</span>
              </p>
            )}
          </>
        )}
      </div>

      <div className={cn("flex flex-col items-center gap-2 px-3 pb-3 pt-2 lg:flex-row lg:flex-wrap lg:justify-center", !ready && "invisible")}>
        <div
          role="group"
          aria-label="Camera view"
          className="flex max-w-full gap-0.5 overflow-x-auto rounded-full border border-border bg-card p-1 [scrollbar-width:none]"
        >
          {VIEWS[id].map(([name, label]) => (
            <button type="button" key={name} className={chip} aria-pressed={view === name} onClick={() => focus(name)}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1">
          {SWITCHES[id].map(([name, label, Icon]) => (
            <button type="button" key={name} className={cn(chip, "border border-border bg-card aria-pressed:border-brand-500")} aria-pressed={!!on[name]} onClick={() => flip(name)}>
              <Icon className="size-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
          <button
            type="button"
            className={cn(chip, "border border-border bg-card aria-pressed:border-brand-500")}
            aria-pressed={turning}
            onClick={() => {
              scene.current?.turn(!turning);
              setTurning(!turning);
            }}
          >
            <Rotate3D className="size-4" aria-hidden="true" />
            <span>Auto turn</span>
          </button>
        </div>
      </div>
    </div>
  );
}
