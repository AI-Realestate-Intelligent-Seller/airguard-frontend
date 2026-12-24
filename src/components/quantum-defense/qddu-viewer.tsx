"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Rotate3D, RotateCcw } from "lucide-react";
import type { mountUnit, View } from "./qddu-scene";

const views: View[] = ["Whole", "Front", "Knob", "Button", "Handle", "Screw"];
const control = "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-3 hover:bg-brand-500/10 aria-pressed:bg-brand-500 aria-pressed:text-white";

export function QdduViewer({ electric }: { electric: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const jaw = useRef<HTMLInputElement>(null);
  const scene = useRef<ReturnType<typeof mountUnit>>(undefined);
  const [loaded, setLoaded] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<View | null>("Whole");
  const [playing, setPlaying] = useState(false);
  const [turning, setTurning] = useState(false);
  const ready = loaded === electric && !failed;

  useEffect(() => () => {
    scene.current?.dispose();
    scene.current = undefined;
  }, []);

  useEffect(() => {
    let active = true;
    import("./qddu-scene").then(async ({ mountUnit }) => {
      if (!active || !canvas.current || !jaw.current) return;
      setFailed(false);
      if (!scene.current) {
        scene.current = mountUnit(canvas.current, jaw.current, () => {
          setView(null);
          setTurning(false);
        });
        const animate = !matchMedia("(prefers-reduced-motion: reduce)").matches;
        scene.current.play(animate);
        setPlaying(animate);
      }
      await scene.current.select(electric);
      if (active) setLoaded(electric);
    }).catch((error) => {
      if (!active) return;
      console.error("QDDU model unavailable", error);
      setFailed(true);
    });
    return () => { active = false; };
  }, [electric]);

  function focus(name: View) {
    scene.current?.turn(false);
    setTurning(false);
    scene.current?.focus(name);
    setView(name);
  }

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="relative h-[clamp(255px,var(--stage-height,43svh),620px)] max-sm:max-h-[78vw] pb-6">
        <div aria-hidden className="absolute inset-x-[24%] bottom-[9%] h-[9%] rounded-[50%] bg-[#122447]/25 blur-xl dark:bg-black/70" />
        {!ready && <div aria-hidden className="absolute inset-0 bg-[length:auto_76%] bg-center bg-no-repeat"
          style={{ backgroundImage: `url(/images/site/quantum-defense/${electric ? "electric" : "emp"}.webp)` }} />}
        <canvas
          ref={canvas}
          role="img"
          aria-label={`QDDU ${electric ? "electric-field concept" : "EMP model"}. Drag or use arrow keys to rotate.`}
          tabIndex={ready ? 0 : -1}
          className={`relative size-full touch-pan-y cursor-grab active:cursor-grabbing ${ready ? "" : "pointer-events-none opacity-0"}`}
          onKeyDown={(e) => {
            if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
            e.preventDefault();
            scene.current?.rotate(e.key === "ArrowLeft" ? -.2 : e.key === "ArrowRight" ? .2 : 0,
              e.key === "ArrowUp" ? -.2 : e.key === "ArrowDown" ? .2 : 0);
          }}
        />
        {ready && <button type="button" aria-label="Reset 3D view" onClick={() => focus("Whole")}
          className="absolute bottom-0 right-4 max-[359px]:bottom-7 grid size-[44px] place-items-center rounded-full border border-navy/15 bg-card hover:text-brand-500">
          <RotateCcw size={17} />
        </button>}
        <p role="status" className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 text-xs text-navy/75">
          {ready ? <><Rotate3D size={16} /> Drag to rotate · </> : !failed ? "Loading 3D · " : ""}
          {electric ? "Concept render" : "EMP model"}
        </p>
      </div>
      <div className={`mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-3 text-xs font-medium ${ready ? "" : "invisible"}`}>
        <div role="group" aria-label="Camera view" className="grid w-full grid-cols-3 justify-center rounded-3xl min-[440px]:flex min-[440px]:w-auto border border-navy/10 bg-card p-1">
          {views.map(name => <button type="button" key={name} className={`${control} max-sm:px-2`} aria-pressed={view === name}
            onClick={() => focus(name)}>{name}</button>)}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1 max-sm:[&_button]:px-2">
          <label className="flex items-center gap-2">Jaw opening
            <input ref={jaw} type="range" min="0" max="170" defaultValue="170" className="h-[44px] w-24 accent-brand-500 sm:w-32"
              onChange={e => { setPlaying(false); scene.current?.jaw(e.currentTarget.valueAsNumber); }} />
          </label>
          <button type="button" className={control} aria-label={playing ? "Pause jaw" : "Play jaw"}
            onClick={() => { scene.current?.play(!playing); setPlaying(!playing); }}>
            {playing ? <Pause size={15} /> : <Play size={15} />}{playing ? "Pause" : "Play"}
          </button>
          <button type="button" className={control} aria-pressed={turning} onClick={() => {
            if (!turning) focus("Whole");
            scene.current?.turn(!turning);
            setTurning(!turning);
          }}>Auto turn</button>
        </div>
      </div>
    </div>
  );
}
