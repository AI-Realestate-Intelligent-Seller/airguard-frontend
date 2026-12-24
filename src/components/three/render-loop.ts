import { NoToneMapping, WebGLRenderTarget, type Camera, type Material, type Object3D, type Scene, type WebGLRenderer } from "three";
import { covered, donePreparing, startPreparing, untilStill, whenStill } from "@/lib/stage-work";

/** Stop scheduling offscreen and reset elapsed time when the tab or stage returns. */
export function visibleFrames(element: HTMLElement, draw: (dt: number, now: number) => void) {
  let visible = false;
  let frame = 0;
  let last = 0;
  const tick = (now: number) => {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
    last = now;
    if (!covered(element)) draw(dt, now);
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    cancelAnimationFrame(frame);
    last = 0;
    if (visible && !document.hidden) frame = requestAnimationFrame(tick);
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(element);
  document.addEventListener("visibilitychange", sync);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    document.removeEventListener("visibilitychange", sync);
  };
}

/**
 * Compile a scene's shaders a few at a time, giving the page its frames in between. Left to the
 * first render they are all compiled on the spot, which freezes the page (for seconds, on
 * integrated graphics). Browsers with parallel compilation are waited for; the rest get the work in
 * small slices. Transmissive glass draws the scene once more into an off-screen target, which needs
 * its own set of shaders, so those are prepared too. It stops while the page is scrolling or the
 * stage is covered, so it never takes frames from something moving.
 */
async function warmUp(stage: HTMLElement, renderer: WebGLRenderer, scene: Scene, camera: Camera, gone: () => boolean) {
  const rest = async () => {
    await new Promise((r) => setTimeout(r, 8));
    await whenStill();
    while (covered(stage) && !gone()) await new Promise((r) => setTimeout(r, 200));
  };
  const meshes = new Map<string, Object3D>();
  let glass = false;
  scene.traverse((o) => {
    const { material, isInstancedMesh } = o as { material?: Material | Material[]; isInstancedMesh?: boolean };
    if (!material) return;
    const list = [material].flat();
    meshes.set(list.map((m) => m.uuid).join() + (isInstancedMesh ? "i" : ""), o);
    if (list.some((m) => ((m as { transmission?: number }).transmission ?? 0) > 0)) glass = true;
  });
  const finished = new Set<unknown>();
  const target = glass ? new WebGLRenderTarget(1, 1) : null;
  const tone = renderer.toneMapping;
  for (const offscreen of glass ? [true, false] : [false]) {
    for (const mesh of meshes.values()) {
      if (offscreen) {
        renderer.setRenderTarget(target);
        renderer.toneMapping = NoToneMapping;
      }
      renderer.compile(mesh, camera, scene);
      renderer.setRenderTarget(null);
      renderer.toneMapping = tone;
      for (const program of [...(renderer.info.programs ?? [])] as unknown as { isReady: () => boolean; getUniforms: () => void; getAttributes: () => void }[]) {
        if (finished.has(program)) continue;
        finished.add(program);
        while (!program.isReady()) {
          await rest();
          if (gone()) return;
        }
        program.getUniforms(); // finishes the program now, rather than in the first render
        program.getAttributes();
        await rest();
        if (gone()) return;
      }
    }
  }
  target?.dispose();
}

/** Orbiting the camera leaves the shadow map valid until a model part moves. */
export function modelFrames(
  stage: HTMLElement,
  renderer: WebGLRenderer,
  draw: (dt: number) => void,
  /** Compile this scene's shaders in the background first; `onReady` runs after its first picture. */
  warm?: { scene: Scene; camera: Camera; onReady: () => void }
) {
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const maxRatio = renderer.getPixelRatio();
  let elapsed = 0;
  let samples = 0;
  // Keep the last picture while scrolling past a homepage model. Product anatomy
  // scenes are driven by the scroll position and must continue drawing.
  const pause = stage.hasAttribute("data-pause-on-scroll");
  let resumeAt = 0;
  // (a pinned section stands still while its scrolling plays it, so it keeps drawing)
  const scrolling = () => { if (!stage.closest("[data-pinned]")) resumeAt = performance.now() + 100; };
  if (pause) window.addEventListener("scroll", scrolling, { passive: true });
  let warming = !!warm;
  let disposed = false;
  const stop = visibleFrames(stage, (dt, now) => {
    // (a section that is just opening shows its first picture until it has opened: redrawing the
    // model and the moving edge together is too much for small graphics chips)
    if (warming || now < resumeAt || stage.closest("[data-opening]")) return;
    // Respond to sustained frame times and recover resolution gradually.
    elapsed += dt;
    samples++;
    if (elapsed >= 1) {
      const ratio = renderer.getPixelRatio();
      const fps = samples / elapsed;
      const next = fps < 40 ? Math.max(Math.min(maxRatio, 0.75), ratio - 0.25)
        : fps > 55 ? Math.min(maxRatio, ratio + 0.125) : ratio;
      if (next !== ratio) renderer.setPixelRatio(next);
      elapsed = samples = 0;
    }
    draw(dt);
  });
  if (warm) {
    startPreparing(stage);
    // If it fails, the first render compiles whatever is missing.
    warmUp(stage, renderer, warm.scene, warm.camera, () => disposed).catch(() => {}).then(() => {
      if (disposed) return;
      donePreparing(stage);
      warming = false;
      draw(1 / 60); // even off screen, so the first picture is there when the stage scrolls in
      warm.onReady();
    });
  }
  return () => {
    disposed = true;
    donePreparing(stage);
    stop();
    window.removeEventListener("scroll", scrolling);
  };
}

/**
 * Build a homepage model during a pause near its section, never on a fast pass through.
 * A section that opens with a reveal is clipped away until then, and a clipped element never
 * counts as near the screen, so the reveal's own (unclipped) box is watched instead.
 */
export function mountWhenSettled(stage: HTMLElement, mount: () => Promise<void>, margin = "70% 0px") {
  let timer = 0;
  const cancel = () => {
    clearTimeout(timer);
    window.removeEventListener("scroll", schedule);
  };
  function schedule() {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (covered(stage)) return; // the next scroll asks again
      if (untilStill() > 0) return schedule(); // something is still moving
      cancel();
      observer.disconnect();
      // a scene that compiles in the background stays "preparing" until it has been drawn (modelFrames)
      void mount().catch(() => donePreparing(stage));
    }, 160);
  }
  const observer = new IntersectionObserver(([entry]) => {
    cancel();
    if (!entry.isIntersecting) donePreparing(stage);
    else {
      startPreparing(stage);
      window.addEventListener("scroll", schedule, { passive: true });
      schedule();
    }
  }, { rootMargin: margin });
  observer.observe(stage.closest("[data-reveal]") ?? stage);
  return () => {
    cancel();
    observer.disconnect();
    donePreparing(stage);
  };
}
