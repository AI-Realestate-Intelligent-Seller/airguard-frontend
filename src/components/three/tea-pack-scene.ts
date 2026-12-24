import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { modelFrames } from "./render-loop";

/*
 * An Arcane Herb pack in 3D (illustrative): the photographed front wrapped over a simple stand-up
 * pouch, deep at the foot and flat at the seal. There is no photo of the back, so the pack turns only
 * as far as its sides.
 */
export type PackView = "full" | "label" | "herbs" | "seal";

/*
 * The pack's outline in its pictures (848 × 1284, the same in all of them): how far down, and the left
 * and right edge there. Both sides are cut to it, a few pixels in, so that they meet along the edges.
 */
const W = 848, H = 1284, TOP = 9, BOTTOM = 1272;
const EDGES = [[0, 17, 826], [0.01, 13, 828], [0.3, 12, 829], [0.6, 7, 839], [0.85, 10, 836], [0.95, 13, 832], [0.98, 14, 828], [1, 24, 818]];
function edges(down: number) {
  const i = Math.max(1, EDGES.findIndex(([at]) => at >= down));
  const [a, b] = [EDGES[i - 1], EDGES[i]];
  const k = (down - a[0]) / (b[0] - a[0]);
  return [T.MathUtils.lerp(a[1], b[1], k) + 4, T.MathUtils.lerp(a[2], b[2], k) - 4];
}
/** A point of the outline's width (`u` from -1 to 1) and height (`v` from 0 to 1), in the picture and in space. */
function place(u: number, v: number) {
  const [left, right] = edges(1 - v);
  const s = T.MathUtils.lerp(left, right, (u + 1) / 2) / W;
  return { s, t: 1 - T.MathUtils.lerp(BOTTOM, TOP, v) / H, x: ((s - 0.5) * W) / H, y: v };
}
const TURN = 1.15;
const VIEWS: Record<PackView, [eye: [number, number, number], target: [number, number, number]]> = {
  full: [[0.85, 0.72, 2.75], [0, 0.49, 0]],
  label: [[0, 0.44, 1.75], [0, 0.375, 0.1]],
  herbs: [[0.17, 0.5, 1.05], [0.125, 0.47, 0.1]],
  seal: [[-0.3, 0.98, 1.25], [0, 0.86, 0]],
};

/** How far the pouch stands out from its middle, `v` of the way up. */
const depth = (v: number) =>
  (0.012 + 0.125 * (1 - T.MathUtils.smoothstep(v, 0.12, 0.84)) * (0.86 + 0.14 * T.MathUtils.smoothstep(v, 0, 0.12))) *
  (1 - T.MathUtils.smoothstep(v, 0.97, 1));
const bulge = (u: number) => Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 3.2));

function side(front: boolean) {
  const cols = 72, rows = 90;
  const geometry = new T.PlaneGeometry(2, 1, cols, rows);
  const p = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    // (columns closer together at the edges, where the pouch curves away)
    const u = Math.sin((p.getX(i) * Math.PI) / 2);
    const v = p.getY(i) + 0.5;
    const { s, t, x, y } = place(front ? u : -u, v);
    p.setXYZ(i, x, y, (front ? 1 : -1) * depth(v) * bulge(u));
    uv.setXY(i, s, t);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function foot() {
  const shape = new T.Shape();
  for (let i = 0; i <= 80; i++) {
    const u = Math.cos((i / 40) * Math.PI);
    const z = (i <= 40 ? 1 : -1) * depth(0) * bulge(u);
    const { x } = place(u, 0);
    if (i) shape.lineTo(x, z);
    else shape.moveTo(x, z);
  }
  return new T.ShapeGeometry(shape).rotateX(Math.PI / 2).translate(0, 0.001, 0);
}

export function mountTeaPack(canvas: HTMLCanvasElement, { still, onManual }: { still: boolean; onManual: () => void }) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene();
  const front = new T.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.35 });
  const back = new T.MeshStandardMaterial({ roughness: 0.5 });
  const pack = new T.Group();
  pack.add(new T.Mesh(side(true), front), new T.Mesh(side(false), back), new T.Mesh(foot(), new T.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.6, side: T.DoubleSide })));
  const plain = document.createElement("canvas");
  plain.width = 4;
  plain.height = 256;
  const ctx = plain.getContext("2d")!;
  const tint = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [at, colour] of [[0, "#f1f1ef"], [0.42, "#e9e8e6"], [0.62, "#b99b7c"], [0.8, "#a9743f"], [1, "#a56c33"]] as const) tint.addColorStop(at, colour);
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 4, 256);
  back.map = new T.CanvasTexture(plain);
  back.map.colorSpace = T.SRGBColorSpace;

  const soft = document.createElement("canvas");
  soft.width = soft.height = 256;
  const pen = soft.getContext("2d")!;
  pen.filter = "blur(20px)";
  pen.fillStyle = "rgba(20,16,10,.8)";
  pen.fillRect(58, 96, 140, 64);
  const shadow = new T.Mesh(new T.PlaneGeometry(1.25, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(soft), transparent: true, opacity: 0.55, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.004;
  // The photo is already lit: mostly even light, and one lamp to shade the pack as it turns.
  const key = new T.DirectionalLight(0xffffff, 0.85);
  key.position.set(-0.9, 1.6, 2.4);
  scene.add(pack, shadow, key, new T.HemisphereLight(0xffffff, 0xf0e6da, 2.45));

  const camera = new T.PerspectiveCamera(26, 1, 0.05, 20);
  const orbit = new OrbitControls(camera, canvas);
  Object.assign(orbit, { enablePan: false, enableDamping: true, dampingFactor: 0.07, minDistance: 0.7, maxDistance: 5, minPolarAngle: 0.9, maxPolarAngle: 1.62, minAzimuthAngle: -TURN, maxAzimuthAngle: TURN });
  canvas.style.touchAction = "pan-y"; // one finger up or down still scrolls the page
  const wheel = (e: WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) e.stopImmediatePropagation(); // so does the wheel; a pinch zooms
  };
  canvas.addEventListener("wheel", wheel, true);

  let view: PackView | null = "full";
  let sway: number | null = null;
  let dirty = true;
  let glide: { eye: T.Vector3; target: T.Vector3; toEye: T.Vector3; toTarget: T.Vector3; t: number } | null = null;
  function glideTo(toEye: T.Vector3, toTarget: T.Vector3, instant = still) {
    if (instant) {
      glide = null;
      camera.position.copy(toEye);
      orbit.target.copy(toTarget);
    } else glide = { eye: camera.position.clone(), target: orbit.target.clone(), toEye, toTarget, t: 0 };
    dirty = true;
  }
  function focus(name: PackView, instant = still) {
    const [eye, target] = VIEWS[name];
    view = name;
    const point = new T.Vector3(...target);
    // Step back on upright stages, so what is shown still fits across.
    const back = camera.aspect < 0.8 ? 0.8 / camera.aspect : 1;
    glideTo(new T.Vector3(...eye).sub(point).multiplyScalar(back).add(point), point, instant);
  }
  function manual() {
    view = null;
    glide = null;
    sway = null;
    onManual();
  }
  orbit.addEventListener("start", manual);
  orbit.addEventListener("change", () => { dirty = true; });

  const observer = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (view && !glide) focus(view, true);
    dirty = true;
  });
  observer.observe(canvas);

  const around = new T.Spherical();
  let ratio = renderer.getPixelRatio();
  const stop = modelFrames(canvas, renderer, (dt) => {
    if (!front.map) return;
    if (glide) {
      glide.t = Math.min(1, glide.t + dt / 0.9);
      const k = T.MathUtils.smootherstep(glide.t, 0, 1);
      camera.position.lerpVectors(glide.eye, glide.toEye, k);
      orbit.target.lerpVectors(glide.target, glide.toTarget, k);
      if (glide.t === 1) glide = null;
      dirty = true;
    } else if (sway !== null) {
      // side to side, starting from where it stands
      sway += dt * 0.55;
      around.setFromVector3(camera.position.clone().sub(orbit.target));
      around.theta = Math.sin(sway) * 0.95;
      camera.position.setFromSpherical(around).add(orbit.target);
      dirty = true;
    }
    orbit.update(dt);
    if (renderer.getPixelRatio() !== ratio) {
      ratio = renderer.getPixelRatio();
      dirty = true;
    }
    if (!dirty) return;
    dirty = false;
    renderer.render(scene, camera);
  });

  const loader = new T.TextureLoader();
  const labels = new Map<string, Promise<T.Texture>>();
  let request = 0;
  let disposed = false;
  return {
    /** Dresses the pack in another blend's label; false if yet another was asked for meanwhile. */
    async show(url: string) {
      const turn = ++request;
      const pending = labels.get(url) ?? loader.loadAsync(url);
      labels.set(url, pending);
      const label = await pending.catch((error) => {
        labels.delete(url);
        throw error;
      });
      if (disposed) label.dispose();
      if (disposed || turn !== request) return false;
      label.colorSpace = T.SRGBColorSpace;
      label.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      if (!front.map) front.needsUpdate = true;
      front.map = label;
      sway = null;
      focus("full", true);
      return true;
    },
    focus(name: PackView) {
      sway = null;
      focus(name);
    },
    turn(on: boolean) {
      view = null;
      const theta = Math.atan2(camera.position.x - orbit.target.x, camera.position.z - orbit.target.z);
      sway = on ? Math.asin(T.MathUtils.clamp(theta / 0.95, -1, 1)) : null;
    },
    zoom(factor: number) {
      const target = glide?.toTarget ?? orbit.target.clone();
      const offset = (glide?.toEye ?? camera.position).clone().sub(target);
      offset.setLength(T.MathUtils.clamp(offset.length() * factor, orbit.minDistance, orbit.maxDistance));
      view = null;
      glideTo(offset.add(target), target);
    },
    rotate(dx: number, dy: number) {
      manual();
      around.setFromVector3(camera.position.clone().sub(orbit.target));
      around.theta = T.MathUtils.clamp(around.theta + dx, -TURN, TURN);
      around.phi = T.MathUtils.clamp(around.phi + dy, orbit.minPolarAngle, orbit.maxPolarAngle);
      camera.position.setFromSpherical(around).add(orbit.target);
      dirty = true;
    },
    dispose() {
      disposed = true;
      stop();
      observer.disconnect();
      canvas.removeEventListener("wheel", wheel, true);
      orbit.dispose();
      for (const pending of labels.values()) pending.then((label) => label.dispose(), () => {});
      scene.traverse((obj) => {
        if (!(obj instanceof T.Mesh)) return;
        obj.geometry.dispose();
        obj.material.map?.dispose();
        obj.material.dispose();
      });
      renderer.dispose();
    },
  };
}
