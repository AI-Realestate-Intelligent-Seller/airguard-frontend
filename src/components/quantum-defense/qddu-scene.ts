import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { visibleFrames } from "../three/render-loop";

// Camera positions and mechanism dimensions from magnet_clamp_v2_offline_preview.html.
const views = {
  Whole: [[-.4,.27,.66],[-.03,.096,0]],
  Front: [[0,.15,.92],[-.025,.1,0]],
  Knob: [[-.44,.24,.3],[-.15,.095,0]],
  Button: [[.02,.17,.33],[.11,.118,.065]],
  Handle: [[-.25,.31,.27],[-.035,.165,-.038]],
  Screw: [[.36,.19,.12],[.115,.095,-.02]],
} as const;
export type View = keyof typeof views;

function release(root: T.Object3D) {
  root.traverse(obj => {
    if (!(obj instanceof T.Mesh)) return;
    obj.geometry.dispose();
    for (const material of [obj.material].flat()) {
      for (const value of Object.values(material)) {
        if (value instanceof T.Texture) {
          value.dispose();
          value.image?.close?.();
        }
      }
      material.dispose();
    }
  });
}

async function loadClamp(finish: string) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.loadAsync(`/models/qddu/${finish}.glb`);
  const jaw = scene.getObjectByName("Right_jaw_-_slides_along_X");
  const screw = scene.getObjectByName("Screw_and_knob_-_turns_about_X");
  if (!jaw || !screw) {
    release(scene);
    throw new Error("Missing clamp mechanism");
  }
  return { scene, jaw, screw, origin: jaw.position.x };
}

// Softbox reflections for the black housing and metal fittings.
function studio(renderer: T.WebGLRenderer) {
  const room = new T.Scene();
  const panel = (w: number, h: number, d: number, x: number, y: number, z: number, intensity: number) => {
    const box = new T.Mesh(new T.BoxGeometry(w,h,d), new T.MeshBasicMaterial({
      color: new T.Color(intensity, intensity, intensity), side: T.DoubleSide,
    }));
    box.position.set(x,y,z);
    room.add(box);
  };
  panel(10,6,10,0,2,0,.13);
  panel(9.8,.02,9.8,0,-.95,0,.42);
  panel(3.4,.04,1.5,-.4,4.4,.9,7.5);
  panel(4.4,.04,2.2,-.2,4.45,-1.1,2.4);
  panel(.04,2.4,2,-4.4,2,1.6,4.2);
  panel(.04,3.2,.7,4.5,1.6,-1.2,5);
  panel(.9,3.4,.04,-2.3,1.5,4.6,4.5);
  panel(.35,3.4,.04,.9,1.6,4.6,2.2);
  panel(6,2.4,.04,-.4,2.6,-4.6,4.5);
  const generator = new T.PMREMGenerator(renderer);
  const env = generator.fromScene(room,.012,.1,20);
  generator.dispose();
  release(room);
  return env;
}

export function mountUnit(canvas: HTMLCanvasElement, slider: HTMLInputElement, onManual: () => void) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = T.NeutralToneMapping;
  const scene = new T.Scene();
  const env = studio(renderer);
  scene.environment = env.texture;
  const key = new T.DirectionalLight(0xfffaf4, 1.7);
  key.position.set(-.22,1.35,.34);
  scene.add(key);
  const camera = new T.PerspectiveCamera(26,1,.01,10);
  const orbit = new OrbitControls(camera, canvas);
  Object.assign(orbit, { enablePan: false, enableDamping: true, dampingFactor: .08,
    minDistance: .12, maxDistance: 2.2, maxPolarAngle: 1.55, autoRotateSpeed: -1.4 });
  canvas.style.touchAction = "pan-y";
  const wheel = (e: WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) e.stopImmediatePropagation();
  };
  canvas.addEventListener("wheel", wheel, true);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let opening = 170;
  let view: View | null = "Whole";
  let destination: { eye: T.Vector3; target: T.Vector3 } | null = null;
  let dirty = true;
  function focus(name: View, instant = false) {
    view = name;
    const [position, point] = views[name];
    const eye = new T.Vector3(...position);
    const target = new T.Vector3(...point);
    if (name === "Button") {
      eye.x += (opening - 170) / 1000;
      target.x += (opening - 170) / 1000;
    }
    const wide = name === "Whole" || name === "Front";
    const scale = wide ? Math.max(1, 1.14 / camera.aspect) : camera.aspect < 1 ? 1.3 : 1;
    eye.sub(target).multiplyScalar(scale).add(target);
    if (instant || motion.matches) {
      camera.position.copy(eye);
      orbit.target.copy(target);
      destination = null;
    } else destination = { eye, target };
    dirty = true;
  }
  function manual() {
    view = null;
    destination = null;
    orbit.autoRotate = false;
    onManual();
  }
  orbit.addEventListener("start", manual);
  orbit.addEventListener("change", () => { dirty = true; });
  const resize = () => {
    const {clientWidth: w, clientHeight: h} = canvas;
    if (!w || !h) return;
    renderer.setSize(w,h,false);
    camera.aspect = w/h;
    camera.updateProjectionMatrix();
    if (view) focus(view,true);
    dirty = true;
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  let active: Awaited<ReturnType<typeof loadClamp>> | undefined;
  const models = new Map<string, ReturnType<typeof loadClamp>>();
  let disposed = false;
  let request = 0;
  let playing = false;
  let from = opening, to = 90, elapsed = 0, duration = 6;
  function applyJaw(value: number) {
    // Keep the right button framed throughout the slide, including during a camera transition.
    if (view === "Button") {
      const dx = (value - opening) / 1000;
      camera.position.x += dx;
      orbit.target.x += dx;
      if (destination) {
        destination.eye.x += dx;
        destination.target.x += dx;
      }
    }
    opening = value;
    slider.value = String(value);
    if (!active) return;
    const travel = 170 - value;
    active.jaw.position.x = active.origin - travel / 1000;
    active.screw.rotation.x = travel / 4 * Math.PI * 2;
    dirty = true;
  }
  function moveTo(end: number, delay: number) {
    from = opening;
    to = end;
    elapsed = -delay;
    duration = Math.max(.8,6 * Math.abs(to-from)/80);
  }
  const stop = visibleFrames(canvas, dt => {
    if (!active) return;
    if (playing) {
      elapsed += dt;
      if (elapsed > 0) {
        applyJaw(T.MathUtils.lerp(from,to,T.MathUtils.smoothstep(elapsed,0,duration)));
        if (elapsed >= duration) moveTo(to === 90 ? 170 : 90,.9);
      }
    }
    if (destination) {
      const alpha = 1 - Math.exp(-6.3*dt);
      camera.position.lerp(destination.eye,alpha);
      orbit.target.lerp(destination.target,alpha);
      if (camera.position.distanceTo(destination.eye) < .0005) destination = null;
      dirty = true;
    }
    orbit.update(dt);
    if (dirty) {
      renderer.render(scene,camera);
      dirty = false;
    }
  });
  return {
    async select(electric: boolean) {
      const id = ++request;
      const finish = electric ? "yellow" : "silver";
      const pending = models.get(finish) ?? loadClamp(finish);
      models.set(finish,pending);
      const model = await pending.catch(error => {
        models.delete(finish);
        throw error;
      });
      if (disposed || id !== request) return;
      if (active) scene.remove(active.scene);
      active = model;
      scene.add(active.scene);
      applyJaw(opening);
    },
    focus,
    turn(enabled: boolean) { orbit.autoRotate = enabled; },
    play(enabled: boolean) {
      playing = enabled;
      if (enabled) moveTo(opening > 91 ? 90 : 170,.3);
    },
    jaw(value: number) { playing = false; applyJaw(value); },
    rotate(dx: number, dy: number) {
      manual();
      const offset = new T.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
      offset.theta += dx;
      offset.phi = T.MathUtils.clamp(offset.phi + dy,.05,1.55);
      camera.position.setFromSpherical(offset).add(orbit.target);
      dirty = true;
    },
    dispose() {
      disposed = true;
      stop();
      observer.disconnect();
      canvas.removeEventListener("wheel",wheel,true);
      orbit.dispose();
      for (const pending of models.values()) pending.then(model => release(model.scene), () => {});
      env.dispose();
      renderer.dispose();
    },
  };
}
