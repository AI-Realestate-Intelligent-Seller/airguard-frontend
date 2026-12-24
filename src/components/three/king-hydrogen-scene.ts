import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { modelFrames } from "./render-loop";

/*
 * The King Hydrogen cabinets on the products page. Models, camera positions, lights and the glass,
 * water and light shaders come from the supplied viewers (King_Hydrogen_Founder_3D.html,
 * King_Hydrogen_Monarch_3D.html, Water_Distiller_3D.html, King_Hydrogen_Aurora_3D_v2.html and
 * King_Hydrogen_Gold_3D.html, the King’s Guard); the GLBs are the same models, compressed. To add an edition: put its GLB in public/models/king-hydrogen,
 * describe it in CABINETS here, add it to EDITIONS in data/king-hydrogen.ts and give it its views in
 * king-hydrogen/kh-viewer.tsx.
 */

export type CabinetId = "aurora" | "founder" | "monarch" | "simplestill" | "kingguard";
export type CabinetView = "hero" | "front" | "crest" | "art" | "jar" | "bay" | "controls" | "top" | "vents" | "side" | "back";
/** What can be switched: the Aurora's LED and bubbles, the Monarch's light and its colour cycle, water in the jar. */
export type CabinetSwitch = "led" | "bubbles" | "rgb" | "cycle" | "water";

type Shot = [eye: [number, number, number], target: [number, number, number]];
type Shots = Partial<Record<CabinetView, Shot>> & { hero: Shot };

const SHARED: Shots = {
  hero: [[0.52, 0.44, 1.42], [-0.168, 0.19, -0.115]],
  front: [[-0.16, 0.27, 1.75], [-0.168, 0.2, 0]],
  crest: [[-0.12, 0.24, 0.62], [-0.24, 0.145, 0]],
  controls: [[0.03, 0.39, 0.42], [-0.08, 0.343, 0]],
  side: [[-1.05, 0.48, 0.98], [-0.17, 0.19, -0.12]],
  back: [[-1, 0.48, -1.2], [-0.17, 0.19, -0.12]],
};

type Cabinet = {
  body: string;
  /** Water and bubbles in a file of their own, fetched when first asked for. */
  water?: string;
  shots: Shots;
  studio: "soft" | "bright" | "dark" | "gold";
  key: { position: [number, number, number]; color: number; day: number; night: number };
};

const KEY = { position: [0.9, 1.1, 0.9] as [number, number, number], color: 0xffffff, day: 1.3, night: 0.7 };
const file = (name: string) => `/models/king-hydrogen/${name}.glb`;

const CABINETS: Record<CabinetId, Cabinet> = {
  founder: {
    body: file("founder"),
    water: file("founder-water"),
    shots: { ...SHARED, jar: [[0.16, 0.21, 0.62], [-0.08, 0.135, -0.04]] },
    studio: "soft",
    key: KEY,
  },
  monarch: {
    body: file("monarch"),
    shots: { ...SHARED, bay: [[-0.02, 0.24, 0.62], [-0.082, 0.145, -0.12]] },
    studio: "soft",
    key: KEY,
  },
  simplestill: {
    body: file("simplestill"),
    water: file("simplestill-water"),
    shots: {
      ...SHARED,
      jar: [[0.1, 0.21, 0.6], [-0.085, 0.15, -0.04]],
      controls: [[0.1, 0.4, 0.36], [-0.045, 0.352, -0.02]],
      vents: [[-0.1, 0.66, 0.42], [-0.225, 0.375, -0.07]],
    },
    studio: "bright",
    key: { ...KEY, day: 0.7, night: 0.4 },
  },
  aurora: {
    body: file("aurora"),
    shots: {
      hero: [[0.9, 0.55, 1.09], [-0.168, 0.195, -0.115]],
      crest: [[-0.1, 0.23, 0.62], [-0.235, 0.145, 0]],
      jar: [[0.25, 0.21, 0.62], [-0.085, 0.125, -0.05]],
      controls: SHARED.controls,
      top: [[0.18, 0.86, 0.42], [-0.166, 0.41, -0.114]],
      side: [[-1.15, 0.52, 1], [-0.17, 0.2, -0.12]],
      back: [[-1.05, 0.5, -1.2], [-0.17, 0.2, -0.12]],
    },
    studio: "dark",
    key: { position: [-0.9, 0.75, 0.85], color: 0xfff8f0, day: 1.5, night: 1.1 },
  },
  kingguard: {
    body: file("kings-guard"),
    shots: {
      hero: [[0.52, 0.36, 1.44], [-0.168, 0.19, -0.115]],
      front: [[-0.17, 0.25, 1.75], [-0.17, 0.2, 0]],
      crest: [[-0.12, 0.22, 0.62], [-0.255, 0.145, 0]],
      art: [[0.05, 0.24, 0.64], [-0.082, 0.145, 0]],
      controls: [[0.03, 0.38, 0.42], [-0.08, 0.343, 0]],
      side: [[-1.05, 0.42, 0.98], [-0.17, 0.19, -0.12]],
      back: [[-1, 0.42, -1.2], [-0.17, 0.19, -0.12]],
    },
    studio: "gold",
    key: KEY,
  },
};

/* ── Materials ─────────────────────────────────────────────────────────────────────────────── */

/** Light through glass: what it adds is added in full, what it hides follows its own alpha. */
const GLASSY = {
  transparent: true,
  depthWrite: false,
  blending: T.CustomBlending,
  blendSrc: T.OneFactor,
  blendDst: T.OneMinusSrcAlphaFactor,
} as const;

/** Clear glass, PET and water: faint face-on, denser and brighter toward the edges. */
function clear(name: string, [edge, tint, face, power]: [string, string, string, string]) {
  const material = new T.MeshStandardMaterial({ name, color: 0, roughness: 0.05, side: T.DoubleSide, ...GLASSY });
  material.customProgramCacheKey = () => `kh-${edge}-${tint}`;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float f=1.-abs(dot(normalize(vViewPosition),normal));float e=pow(f,${power});
      float al=clamp(${face}+e*${edge},0.,.9);outgoingLight=pow(min(outgoingLight*.42,vec3(1.))+vec3(${tint})*al,vec3(2.2));diffuseColor.a=al;
      #include <opaque_fragment>`
    );
  };
  return material;
}

const BUBBLE_VERTEX = `varying vec3 n,v;void main(){mat4 m=modelViewMatrix;
#ifdef USE_INSTANCING
m=m*instanceMatrix;
#endif
vec4 p=m*vec4(position,1.);n=normalize(mat3(m)*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`;

const bubble = () =>
  new T.ShaderMaterial({
    ...GLASSY,
    vertexShader: BUBBLE_VERTEX,
    fragmentShader:
      "varying vec3 n,v;void main(){vec3 N=normalize(n);float f=1.-abs(dot(N,normalize(v)));float rim=smoothstep(.3,.95,f);float hi=pow(max(dot(N,normalize(vec3(-.45,.6,.66))),0.),40.);gl_FragColor=vec4(vec3(.62,.72,.78)*rim+vec3(hi),rim*.95+hi*.6);}",
  });

/** The Aurora's bubbles take the colour of its LED. */
const litBubble = (glow: T.IUniform<number>) =>
  new T.ShaderMaterial({
    ...GLASSY,
    uniforms: { g: glow },
    vertexShader: BUBBLE_VERTEX,
    fragmentShader:
      "uniform float g;varying vec3 n,v;void main(){vec3 N=normalize(n);float f=1.-abs(dot(N,normalize(v)));float rim=smoothstep(.25,.95,f);float hi=pow(max(dot(N,normalize(vec3(-.45,.6,.66))),0.),40.);vec3 c=mix(vec3(.35),vec3(.42,.64,1.),g);gl_FragColor=vec4(c*(rim*.8+.10)+vec3(hi*.95),rim*.55+.06);}",
  });

/** The Aurora's jar, lit blue from above. */
function litGlass(name: string, glow: T.IUniform<number>) {
  const material = new T.MeshPhysicalMaterial({
    name, color: 0, roughness: 0.02, metalness: 0, opacity: 0.1, side: T.DoubleSide, ...GLASSY,
  });
  material.customProgramCacheKey = () => "kh-lit-glass";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGlow = glow;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vH;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvH=(modelMatrix*vec4(position,1.)).y;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vH;uniform float uGlow;")
      .replace(
        "#include <opaque_fragment>",
        `float f=1.-abs(dot(normalize(vViewPosition),normal));float e=pow(f,3.2);float h=mix(1.,.55,smoothstep(.02,.26,vH));
        outgoingLight+=uGlow*vec3(.012,.07,.95)*(e*.95+.03*h)*h;
        float sp=max(max(reflectedLight.directSpecular.r+reflectedLight.indirectSpecular.r,reflectedLight.directSpecular.g+reflectedLight.indirectSpecular.g),0.);
        float oa=clamp(.05+e*.6+sp*.7,0.,.92);outgoingLight=min(outgoingLight/oa,vec3(1.))*oa;diffuseColor.a=clamp(.03+e*.45,0.,.55);
        #include <opaque_fragment>`
      );
  };
  return material;
}

function litWater(name: string, glow: T.IUniform<number>) {
  const material = new T.MeshPhysicalMaterial({ name, color: 0, roughness: 0.03, side: T.DoubleSide, ...GLASSY });
  material.customProgramCacheKey = () => "kh-lit-water";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGlow = glow;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uGlow;")
      .replace(
        "#include <opaque_fragment>",
        `float up=abs(dot(normalize((vec4(normal,0.)*viewMatrix).xyz),vec3(0.,1.,0.)));float f=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
        outgoingLight=min(outgoingLight*.55,vec3(.5))+uGlow*(vec3(.004,.03,.30)*f+vec3(.03,.10,.42)*smoothstep(.55,1.,up)*.55);diffuseColor.a=.10+.2*f;outgoingLight+=vec3(.0004,.0018,.009)*uGlow;
        #include <opaque_fragment>`
      );
  };
  return material;
}

/** Polished gold also mirrors the ground it stands on: a warm pool in front of the cabinet, which the
 *  studio's reflections (all far away) can't show. `place`: where the cabinet stands (xyz) and its scale (w). */
function mirrorsGround(material: T.Material, blur: number, light: T.IUniform<number>, place: T.IUniform<T.Vector4>) {
  material.customProgramCacheKey = () => `kh-mirror-${blur}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGround = light;
    shader.uniforms.uPlace = place;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWP;uniform float uGround;uniform vec4 uPlace;")
      .replace(
        "#include <opaque_fragment>",
        `vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz),rd=reflect(normalize(vWP-cameraPosition),wn);
        if(rd.y<-.002){vec3 at=(vWP-uPlace.xyz)/uPlace.w;float t=(at.y+.009)/-rd.y;vec3 h=at+rd*t;float w=${blur.toFixed(3)}+t*.05;
        float k=(1.-smoothstep(.255-w,.255+w,h.z))*smoothstep(-.95,-.8,h.z)*smoothstep(-1.45,-1.3,h.x)*(1.-smoothstep(1.,1.15,h.x));
        outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(1.,.93,.80)*.90*uGround,k);}
        #include <opaque_fragment>`
      );
  };
}

/** The King's Guard's gold, as in the supplied viewer. */
function gild(materials: Iterable<T.MeshStandardMaterial>, light: T.IUniform<number>, place: T.IUniform<T.Vector4>) {
  for (const m of new Set(materials)) {
    if (m.name === "Polished gold") {
      m.roughness = 0.07;
      mirrorsGround(m, 0.012, light, place);
    }
    if (m.name === "Brushed gold") {
      mirrorsGround(m, 0.05, light, place);
    }
    if (/^Embossed|^Pale gold/.test(m.name)) {
      m.emissive.setRGB(0.8, 0.5, 0.18);
      m.emissiveIntensity = 0.42;
    }
  }
}

/** Turns a colour around the wheel: the Monarch's light cycles through its spectrum with it. */
const HUE = "vec3 hr(vec3 c,float a){a*=6.2831853;const vec3 k=vec3(.57735);float s=sin(a),q=cos(a);return max(c*q+cross(k,c)*s+k*dot(k,c)*(1.-q),0.);}";

/* ── The studio ────────────────────────────────────────────────────────────────────────────── */

/** Soft boxes around the cabinet, as reflections only. `bright` is for the SimpleStill's brushed steel. */
function studioLight(renderer: T.WebGLRenderer, studio: Cabinet["studio"], night: boolean) {
  const room = new T.Scene();
  const panel = (w: number, h: number, x: number, y: number, z: number, light: number) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(light, light, light), side: T.DoubleSide }));
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  if (studio === "dark") {
    room.background = night ? new T.Color(0.012, 0.013, 0.016) : new T.Color(0.05, 0.052, 0.058);
    panel(9, 3.2, -4, 1.6, -4, night ? 0.55 : 1.25);
    panel(3.4, 4.5, 6, 1.5, 1.5, night ? 1.6 : 2.2);
    panel(1.1, 4, -3.5, 2, 5, night ? 1.6 : 1.7);
    panel(3, 2, -1, 6, -0.5, night ? 0.9 : 1.3);
    panel(0.5, 3, 2.2, 0.8, 5.5, 1);
  } else {
    const k = night ? 0.55 : 1;
    const wall =
      studio === "gold"
        ? "min(.05+.06*(1.-smoothstep(-.3,-.2,n.y))+.75*smoothstep(.35,.9,n.y)+.62*smoothstep(.62,.95,n.x)+.62*smoothstep(.72,.97,-n.x)+smoothstep(.05,.7,-n.z),1.02)"
        : studio === "soft"
        ? ".05+.55*smoothstep(.3,.9,n.y)+.12*smoothstep(.25,.9,n.x)+1.1*smoothstep(.35,.9,-n.z)"
        : ".075+.62*(1.-smoothstep(-.42,.02,n.y))+.75*smoothstep(.2,.9,n.y)+.55*smoothstep(.25,.9,n.x)+.75*smoothstep(.2,.9,-n.z)+.22*smoothstep(.4,.95,-n.x)";
    room.add(
      new T.Mesh(
        new T.SphereGeometry(20, 48, 32),
        new T.ShaderMaterial({
          side: T.BackSide,
          uniforms: { k: { value: k } },
          vertexShader: "varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader: `uniform float k;varying vec3 d;void main(){vec3 n=normalize(d);float v=${wall};gl_FragColor=vec4(vec3(${studio === "gold" ? "1.,.985,.965" : ".99,1.,.97"})*v*k,1.);}`,
        })
      )
    );
    if (studio === "gold") {
      panel(0.5, 5, -4.6, 2.2, 6, 1.3 * k);
      panel(3.4, 2, -1, 7, -0.5, 1.5 * k);
      panel(0.45, 4, 4.6, 1.2, 6, k);
    } else {
      panel(2.6, 4.2, 7, 2.4, 2.5, 2.2 * k);
      panel(0.7, 5, -4.2, 1.6, 6, 2.4 * k);
      panel(3.4, 2, -1, 7, -0.5, 1.6 * k);
      panel(0.35, 4, 3.2, 0.6, 7, 1.5 * k);
    }
  }
  const generator = new T.PMREMGenerator(renderer);
  const target = generator.fromScene(room, studio === "dark" ? 0.02 : 0.012);
  generator.dispose();
  release(room);
  return target;
}

function paint(blur: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.filter = `blur(${blur}px)`;
  draw(ctx);
  return new T.CanvasTexture(canvas);
}

function release(root: T.Object3D) {
  root.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return;
    obj.geometry.dispose();
    if (obj instanceof T.InstancedMesh) obj.dispose();
    for (const material of [obj.material].flat()) {
      for (const value of Object.values(material)) {
        // (the studio reflections are shared, and released with the scene)
        if (value instanceof T.Texture && !value.isRenderTargetTexture) {
          value.dispose();
          value.image?.close?.();
        }
      }
      material.dispose();
    }
  });
}

/* ── A cabinet, ready to stand in the scene ────────────────────────────────────────────────── */

type Loaded = {
  root: T.Group;
  switches: Partial<Record<CabinetSwitch, (on: boolean) => void | Promise<void>>>;
  /** Moves what moves; true when the picture changed. */
  tick: (dt: number) => boolean;
  relight: (env: T.Texture, night: boolean) => void;
};

/**
 * Rising bubbles are a hundred or more small meshes on their own tracks. They are drawn in one go:
 * the tracks move empty nodes, and each frame copies those into one instanced mesh.
 */
function gatherBubbles(root: T.Object3D, clips: T.AnimationClip[], material: T.Material) {
  const byShape = new Map<T.BufferGeometry, T.Mesh[]>();
  root.traverse((obj) => {
    if (!(obj instanceof T.Mesh) || (obj.material as T.Material).name !== "Bubble") return;
    byShape.set(obj.geometry, [...(byShape.get(obj.geometry) ?? []), obj]);
  });
  const group = new T.Group();
  const sets = [...byShape].map(([geometry, nodes]) => {
    const mesh = new T.InstancedMesh(geometry, material, nodes.length);
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    group.add(mesh);
    for (const node of nodes) node.visible = false;
    return { mesh, nodes };
  });
  const mixer = new T.AnimationMixer(root);
  for (const clip of clips) mixer.clipAction(clip).play();
  const move = (dt: number) => {
    mixer.update(dt);
    root.updateMatrixWorld(true);
    for (const { mesh, nodes } of sets) {
      nodes.forEach((node, i) => mesh.setMatrixAt(i, node.matrixWorld));
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  move(1.3); // already rising in the first picture
  return { group, move };
}

const parse = (url: string) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);

async function loadCabinet(id: CabinetId, anisotropy: number): Promise<Loaded> {
  const { scene, animations } = await parse(CABINETS[id].body);
  const root = new T.Group();
  root.add(scene);
  const switches: Loaded["switches"] = {};
  const ticks: ((dt: number) => boolean)[] = [];
  /** Parts whose reflections are set by hand, so they need the studio handed to them. */
  const ownEnv: T.MeshStandardMaterial[] = [];
  /** How brightly the ground shows in the King's Guard's gold. */
  const ground: T.IUniform<number> = { value: 1 };

  const meshes: [T.Mesh, T.MeshStandardMaterial][] = [];
  scene.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return;
    const material = obj.material as T.MeshStandardMaterial;
    for (const map of [material.map, material.normalMap, material.roughnessMap, material.metalnessMap, material.emissiveMap]) {
      if (map) map.anisotropy = anisotropy;
    }
    meshes.push([obj, material]);
  });
  const glow = (m: T.MeshStandardMaterial, r: number, g: number, b: number, intensity: number) => {
    m.emissive.setRGB(r, g, b);
    m.emissiveIntensity = intensity;
  };

  if (id === "aurora") {
    const led: T.IUniform<number> = { value: 1 };
    const lit = new Map<T.MeshStandardMaterial, number>();
    for (const [mesh, m] of meshes) {
      if (m.name === "Clear glass") {
        mesh.material = litGlass(m.name, led);
        mesh.renderOrder = 5;
      } else if (m.name === "Water") {
        mesh.material = litWater(m.name, led);
        mesh.renderOrder = 2;
      } else if (m.name === "Bubble") {
        continue;
      } else if (m.name === "Frosted silicone") {
        const frosted = new T.MeshStandardMaterial({ name: m.name, color: 13227765, roughness: 0.4, transparent: true, opacity: 0.78, emissive: 1454234, emissiveIntensity: 0.5 });
        mesh.material = frosted;
        mesh.renderOrder = 3;
        lit.set(frosted, 0.5);
      } else if (m.name === "Green LED ring") {
        glow(m, 0.08, 1, 0.32, 1); // power light: stays on
      } else {
        if (m.name === "Laser etching") {
          glow(m, 0.1, 0.27, 1, 1);
          m.color.setRGB(0.12, 0.22, 0.5);
          m.transparent = true;
          mesh.renderOrder = 6;
        }
        if (m.name === "Bay liner") {
          m.emissiveIntensity = 0.62;
          m.roughness = 0.3;
        }
        if (m.name === "LED emitters") glow(m, 1, 1, 1, 1);
        if (m.name === "LED pad base") {
          glow(m, 0.01, 0.07, 0.75, 1);
          m.color.setRGB(0, 0, 0.02);
        }
        if (m.name === "Blue LED bar") glow(m, 0.03, 0.14, 1, 1);
        if (m.emissive?.getHex()) lit.set(m, m.emissiveIntensity);
      }
    }
    switches.led = (on) => {
      led.value = on ? 1 : 0;
      for (const [material, intensity] of lit) material.emissiveIntensity = on ? intensity : 0;
    };
    const bubbles = gatherBubbles(scene, animations, litBubble(led));
    root.add(bubbles.group);
    switches.bubbles = (on) => { bubbles.group.visible = on; };
    ticks.push((dt) => {
      if (bubbles.group.visible) bubbles.move(dt);
      return bubbles.group.visible;
    });
  }

  if (id === "founder" || id === "simplestill") {
    for (const [mesh, m] of meshes) {
      if (m.name === "Clear glass" || m.name === "Clear PET plastic") {
        mesh.material = clear(m.name, id === "founder" ? [".30", ".70,.74,.76", ".018", "3.6"] : [".42", ".70,.74,.75", ".022", "3.6"]);
        mesh.renderOrder = 5;
      }
      if (m.name === "Frosted silicone") {
        mesh.material = new T.MeshStandardMaterial({ name: m.name, color: 14211800, roughness: 0.45, transparent: true, opacity: 0.8 });
        mesh.renderOrder = 3;
      }
      if (m.name === "LED emitters") m.color.setRGB(0.2, 0.2, 0.22);
      if (m.name === "Laser etching") {
        glow(m, 0.006, 0.17, 0.52, 1);
        m.color.setRGB(0.012, 0.27, 0.78);
        m.transparent = true;
        mesh.renderOrder = 6;
      }
      if (m.name === "Bay steel occluded") m.aoMapIntensity = 1.15;
    }
    let water: { group: T.Group; move: (dt: number) => void } | null = null;
    let filling: Promise<void> | null = null;
    let wanted = false;
    switches.water = async (on) => {
      wanted = on;
      if (on && !water) {
        filling ??= parse(CABINETS[id].water!)
          .then((gltf) => {
            gltf.scene.traverse((obj) => {
              if (!(obj instanceof T.Mesh) || (obj.material as T.Material).name !== "Water") return;
              obj.material = clear("Water", [".16", ".42,.68,.86", ".055", "2.4"]);
              obj.renderOrder = 2;
            });
            const { group, move } = gatherBubbles(gltf.scene, gltf.animations, bubble());
            const all = new T.Group();
            all.add(gltf.scene, group);
            water = { group: all, move };
            root.add(all);
          })
          .finally(() => { filling = null; });
        await filling;
      }
      if (water) water.group.visible = wanted;
    };
    ticks.push((dt) => {
      if (!water?.group.visible) return false;
      water.move(dt);
      return true;
    });
  }

  if (id === "monarch") {
    const hue: T.IUniform<number> = { value: 0 };
    const power: T.IUniform<number> = { value: 1 };
    let cycling = false;
    const spectrum = (m: T.MeshStandardMaterial) => {
      m.onBeforeCompile = (shader) => {
        shader.uniforms.uH = hue;
        shader.uniforms.uO = power;
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", `#include <common>\nuniform float uH,uO;${HUE}`)
          .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance=hr(totalEmissiveRadiance,uH)*uO;");
      };
      m.customProgramCacheKey = () => "kh-rgb";
    };
    for (const [, m] of meshes) {
      if (m.name === "Bay wall with RGB light") {
        m.emissiveIntensity = 1.05;
        m.envMapIntensity = 0.22;
        ownEnv.push(m);
        spectrum(m);
      }
      if (m.name === "RGB LED emitters") {
        m.emissiveIntensity = 1.25;
        m.color.setRGB(0.06, 0.06, 0.06);
        spectrum(m);
      }
      if (m.name === "Bay liner") {
        m.envMapIntensity = 0.1;
        ownEnv.push(m);
      }
      if (m.name === "LED strip board") {
        m.emissiveIntensity = 0.03;
        m.color.setRGB(0.05, 0.05, 0.06);
      }
    }
    const lamp = new T.PointLight(0x5a4dff, 0.055, 0.24, 2);
    lamp.position.set(-0.08, 0.07, -0.078);
    const spill = paint(20, (ctx) => {
      const colours = ctx.createLinearGradient(28, 0, 228, 0);
      ["#673cff", "#a77bff", "#5fd0ff", "#60d4ff", "#c0b8ff", "#ff6cf0"].forEach((c, i) => colours.addColorStop(i / 5, c));
      ctx.fillStyle = colours;
      ctx.fillRect(52, 52, 152, 152);
    });
    spill.colorSpace = T.SRGBColorSpace;
    const floor = new T.Mesh(
      new T.PlaneGeometry(0.155, 0.165),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { t: { value: spill }, h: hue, o: power },
        vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `${HUE}uniform sampler2D t;uniform float h,o;varying vec2 u;void main(){vec4 c=texture2D(t,u);gl_FragColor=vec4(hr(c.rgb,h)*c.a*.55*o,1.);}`,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(-0.0805, 0.0197, -0.078);
    root.add(lamp, floor);
    const colour = () => lamp.color.setHSL((0.69 + hue.value) % 1, 1, 0.62);
    colour();
    switches.rgb = (on) => {
      power.value = on ? 1 : 0;
      lamp.intensity = on ? 0.055 : 0;
      floor.visible = on;
    };
    switches.cycle = (on) => {
      cycling = on;
      if (!on) hue.value = 0;
      colour();
    };
    ticks.push((dt) => {
      if (!cycling || !power.value) return false;
      hue.value = (hue.value + dt * 0.12) % 1;
      colour();
      return true;
    });
  }

  if (id === "founder" || id === "monarch") {
    const founder = id === "founder";
    for (const [, m] of meshes) {
      if (m.name === "Embossed crest") {
        glow(m, 1, 1, 1, founder ? 0.42 : 0.38);
        m.emissiveMap = m.map;
      }
      if (m.name === "Embossed lettering") {
        if (founder) glow(m, 0.72, 0.8, 0.88, 0.5);
        else glow(m, 0.5, 0.58, 0.68, 0.5);
      }
      if (m.name === "Blue silicone buttons") {
        if (founder) glow(m, 0.012, 0.22, 0.6, 1);
        else glow(m, 0.008, 0.17, 0.55, 1);
      }
      if (m.name === "Green LED ring") glow(m, 0.1, 1, 0.36, 0.8);
    }
  }

  if (id === "kingguard") gild(meshes.map(([, m]) => m), ground, { value: new T.Vector4(0, 0, 0, 1) });

  return {
    root,
    switches,
    tick: (dt) => ticks.map((tick) => tick(dt)).some(Boolean),
    // (three ignores envMapIntensity for reflections that come from scene.environment)
    relight: (env, night) => {
      ground.value = night ? 0.5 : 1;
      for (const material of ownEnv) material.envMap = env;
    },
  };
}

/** The King's Guard for the home page's labelled stage (aurora-scene.ts), standing at `place` (xyz, and w its scale). */
export async function loadKingsGuard(place: T.Vector4) {
  const { scene: root } = await parse(CABINETS.kingguard.body);
  const materials: T.MeshStandardMaterial[] = [];
  root.traverse((obj) => {
    if (obj instanceof T.Mesh) materials.push(obj.material);
  });
  gild(materials, { value: 1 }, { value: place });
  root.position.set(place.x, place.y, place.z);
  root.scale.setScalar(place.w);
  return { root, light: (renderer: T.WebGLRenderer) => studioLight(renderer, "gold", false) };
}

/* ── The viewer ────────────────────────────────────────────────────────────────────────────── */

const GLIDE = 0.9;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function mountCabinets(
  canvas: HTMLCanvasElement,
  { night: startNight, still, onManual }: { night: boolean; still: boolean; onManual: () => void }
) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = T.NoToneMapping; // the materials were balanced without it
  const scene = new T.Scene();
  const key = new T.DirectionalLight();
  key.target.position.set(-0.17, 0.2, 0);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(0.62, 0.55),
    new T.MeshBasicMaterial({
      map: paint(14, (ctx) => {
        ctx.fillStyle = "rgba(0,0,0,.75)";
        ctx.fillRect(56, 72, 144, 112);
      }),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(-0.17, -0.0072, -0.12);
  shadow.visible = false;
  scene.add(key, key.target, shadow);

  const camera = new T.PerspectiveCamera(24, 1, 0.05, 20);
  const orbit = new OrbitControls(camera, canvas);
  Object.assign(orbit, { enablePan: false, enableDamping: true, dampingFactor: 0.07, minDistance: 0.18, maxDistance: 3.2, maxPolarAngle: 1.6, autoRotateSpeed: 1.4 });
  canvas.style.touchAction = "pan-y"; // one finger up or down still scrolls the page
  const wheel = (e: WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) e.stopImmediatePropagation(); // so does the wheel; a pinch zooms
  };
  canvas.addEventListener("wheel", wheel, true);

  let id: CabinetId | null = null;
  let active: Loaded | null = null;
  let view: CabinetView | null = "hero";
  let night = startNight;
  let turning = false;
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
  function focus(name: CabinetView, instant = still) {
    if (!id) return;
    const [eye, target] = CABINETS[id].shots[name] ?? CABINETS[id].shots.hero;
    view = name;
    const point = new T.Vector3(...target);
    // Step back on upright stages, so the cabinet's width still fits.
    const back = camera.aspect < 0.95 ? Math.min(1.9, 0.95 / camera.aspect) : 1;
    glideTo(new T.Vector3(...eye).sub(point).multiplyScalar(back).add(point), point, instant);
  }
  function manual() {
    view = null;
    glide = null;
    turning = false;
    onManual();
  }
  orbit.addEventListener("start", manual);
  orbit.addEventListener("change", () => { dirty = true; });

  const lights = new Map<string, T.WebGLRenderTarget>();
  function relight() {
    if (!id || !active) return;
    const { studio, key: lamp } = CABINETS[id];
    const name = `${studio}-${night}`;
    const env = lights.get(name) ?? studioLight(renderer, studio, night);
    lights.set(name, env);
    scene.environment = env.texture;
    active.relight(env.texture, night);
    key.position.set(...lamp.position);
    key.color.set(lamp.color);
    key.intensity = night ? lamp.night : lamp.day;
    shadow.material.opacity = night ? 0.9 : 0.55;
    dirty = true;
  }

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

  let ratio = renderer.getPixelRatio();
  const stop = modelFrames(canvas, renderer, (dt) => {
    if (!active) return;
    if (active.tick(dt)) dirty = true;
    if (glide) {
      glide.t = Math.min(1, glide.t + dt / GLIDE);
      camera.position.lerpVectors(glide.eye, glide.toEye, ease(glide.t));
      orbit.target.lerpVectors(glide.target, glide.toTarget, ease(glide.t));
      if (glide.t === 1) glide = null;
      dirty = true;
    }
    orbit.autoRotate = turning && !glide;
    orbit.update(dt);
    if (renderer.getPixelRatio() !== ratio) {
      ratio = renderer.getPixelRatio(); // the canvas was cleared when its resolution changed
      dirty = true;
    }
    if (!dirty) return;
    dirty = false;
    renderer.render(scene, camera);
  });

  const loaded = new Map<CabinetId, Promise<Loaded>>();
  let request = 0;
  let disposed = false;
  return {
    /** Puts an edition on the stage; false if another was asked for (or the viewer closed) meanwhile. */
    async select(next: CabinetId, on: Partial<Record<CabinetSwitch, boolean>>) {
      const turn = ++request;
      const pending = loaded.get(next) ?? loadCabinet(next, Math.min(8, renderer.capabilities.getMaxAnisotropy()));
      loaded.set(next, pending);
      const cabinet = await pending.catch((error) => {
        loaded.delete(next);
        throw error;
      });
      if (disposed || turn !== request) return false;
      if (active) scene.remove(active.root);
      id = next;
      active = cabinet;
      relight();
      for (const [name, value] of Object.entries(on)) void cabinet.switches[name as CabinetSwitch]?.(value);
      // Compiled before it joins the scene, so its first picture doesn't stall the page.
      if (renderer.extensions.has("KHR_parallel_shader_compile")) await renderer.compileAsync(cabinet.root, camera, scene).catch(() => {});
      if (disposed || turn !== request) return false;
      scene.add(cabinet.root);
      shadow.visible = true;
      turning = false;
      focus("hero", true);
      return true;
    },
    focus(name: CabinetView) {
      turning = false;
      focus(name);
    },
    turn(enabled: boolean) { turning = enabled; },
    async set(name: CabinetSwitch, on: boolean) {
      await active?.switches[name]?.(on);
      dirty = true;
    },
    night(on: boolean) {
      if (on === night) return;
      night = on;
      relight();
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
      const offset = new T.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
      offset.theta += dx;
      offset.phi = T.MathUtils.clamp(offset.phi + dy, 0.05, orbit.maxPolarAngle);
      camera.position.setFromSpherical(offset).add(orbit.target);
      dirty = true;
    },
    dispose() {
      disposed = true;
      stop();
      observer.disconnect();
      canvas.removeEventListener("wheel", wheel, true);
      orbit.dispose();
      for (const pending of loaded.values()) pending.then((cabinet) => release(cabinet.root), () => {});
      for (const target of lights.values()) target.dispose();
      release(shadow);
      renderer.dispose();
    },
  };
}
