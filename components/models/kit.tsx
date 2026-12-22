"use client";

import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { slots, type Slot } from "@/lib/slots";
import { stage } from "@/lib/stage";

/* ---- materials --------------------------------------------------------- */

/** Rolls highlights off softly. The canvas has no tone mapping, so white would clip. */
function soften<T extends THREE.Material>(material: T): T {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `vec3 over = max(outgoingLight - 0.68, 0.0);
       outgoingLight = min(outgoingLight, 0.68) + 0.32 * (1.0 - exp(-over / 0.42));
       #include <opaque_fragment>`,
    );
  };
  return material;
}

const enamel = (color: string, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
  soften(new THREE.MeshPhysicalMaterial({
    color, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.18, envMapIntensity: 0.75, ...extra,
  }));

function createMaterials() {
  return {
    white: enamel("#e6e5da"),
    olive: enamel("#66752a"),
    deep: enamel("#333c14", { roughness: 0.5 }),
    gold: enamel("#f0b935", { metalness: 0.82, roughness: 0.27, clearcoat: 0.35, envMapIntensity: 1.3 }),
    brass: enamel("#cf9b34", { metalness: 0.8, roughness: 0.42, clearcoat: 0, envMapIntensity: 1.2 }),
    steel: enamel("#cfd0c6", { metalness: 1, roughness: 0.3, clearcoat: 0, envMapIntensity: 1.1 }),
    rubber: enamel("#23260f", { roughness: 0.85, clearcoat: 0 }),
    glass: enamel("#f4f6e6", {
      roughness: 0.06, transparent: true, opacity: 0.3, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false,
    }),
    beam: new THREE.MeshBasicMaterial({
      color: "#f2b61c", transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false,
    }),
    light: new THREE.MeshBasicMaterial({ color: "#fff6cf" }),
    ember: new THREE.MeshBasicMaterial({ color: "#e2790a" }),
  };
}
export type Materials = ReturnType<typeof createMaterials>;

const MaterialContext = createContext<Materials | null>(null);
export const useMaterials = () => useContext(MaterialContext)!;

export function MaterialProvider({ children }: { children: ReactNode }) {
  const materials = useMemo(createMaterials, []);
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials]);
  return <MaterialContext.Provider value={materials}>{children}</MaterialContext.Provider>;
}

/** Creates something disposable once and frees it on unmount. */
export function useOwned<T extends { dispose: () => void }>(make: () => T): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const owned = useMemo(make, []);
  useEffect(() => () => owned.dispose(), [owned]);
  return owned;
}

/* ---- parts ------------------------------------------------------------- */

type MeshProps = Omit<ThreeElements["mesh"], "args">;

/** A box with real rounded edges, so it catches light like a made object. */
export function Box({ size, radius = 0.03, ...rest }: MeshProps & { size: [number, number, number]; radius?: number }) {
  const r = Math.min(radius, Math.min(...size) / 2.01);
  const geometry = useOwned(() => new RoundedBoxGeometry(size[0], size[1], size[2], 3, r));
  return <mesh geometry={geometry} castShadow receiveShadow {...rest} />;
}

export function Rod({ r, h, top, sides = 40, ...rest }: MeshProps & { r: number; h: number; top?: number; sides?: number }) {
  return (
    <mesh castShadow receiveShadow {...rest}>
      <cylinderGeometry args={[top ?? r, r, h, sides]} />
    </mesh>
  );
}

export function Ring({ r, tube, arc, ...rest }: MeshProps & { r: number; tube: number; arc?: number }) {
  return (
    <mesh castShadow receiveShadow {...rest}>
      <torusGeometry args={[r, tube, 18, 72, arc]} />
    </mesh>
  );
}

export function Ball({ r, ...rest }: MeshProps & { r: number }) {
  return (
    <mesh castShadow receiveShadow {...rest}>
      <sphereGeometry args={[r, 32, 24]} />
    </mesh>
  );
}

/** A tube through points. */
export function Pipe({ points, r, ...rest }: MeshProps & { points: [number, number, number][]; r: number }) {
  const geometry = useOwned(() =>
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 64, r, 10));
  return <mesh geometry={geometry} castShadow receiveShadow {...rest} />;
}

/** Text or drawings on a surface, from a 2D canvas. */
export function makeTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/* ---- the industrial parts that three projects share --------------------- */

const hexagon = (r: number) => {
  const s = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
};

/** Hex nut, 1 unit across, lying flat, with a threaded bore. */
export function Nut({ material, ...rest }: ThreeElements["group"] & { material: THREE.Material }) {
  const body = useOwned(() => {
    const shape = hexagon(0.5);
    shape.holes.push(new THREE.Path().absarc(0, 0, 0.27, 0, Math.PI * 2, true));
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: 0.24, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.045, bevelSegments: 5, curveSegments: 48,
    });
    g.center();
    return g;
  });
  return (
    <group {...rest}>
      <mesh geometry={body} material={material} rotation-x={-Math.PI / 2} castShadow receiveShadow />
      {[-0.1, -0.05, 0, 0.05, 0.1].map((y) => (
        <Ring key={y} r={0.243} tube={0.017} material={material} position-y={y} rotation-x={Math.PI / 2} />
      ))}
    </group>
  );
}

const bottleProfile = [
  [0, 0], [0.19, 0], [0.215, 0.03], [0.215, 0.5], [0.2, 0.6], [0.13, 0.7], [0.085, 0.77],
  [0.08, 0.92], [0.1, 0.93], [0.1, 0.97], [0.075, 0.975],
].map(([x, y]) => new THREE.Vector2(x, y));

/** Bottle, 1 unit tall, standing on its base. */
export function Bottle({ material, cap, ...rest }: ThreeElements["group"] & { material: THREE.Material; cap: THREE.Material }) {
  const geometry = useOwned(() =>
    new THREE.LatheGeometry(new THREE.SplineCurve(bottleProfile.slice(1)).getPoints(60), 48));
  return (
    <group {...rest}>
      <mesh geometry={geometry} material={material} castShadow receiveShadow />
      <Rod r={0.1} h={0.09} material={cap} position-y={1} />
      <Ring r={0.218} tube={0.012} material={cap} position-y={0.16} rotation-x={Math.PI / 2} />
      <Ring r={0.218} tube={0.012} material={cap} position-y={0.44} rotation-x={Math.PI / 2} />
    </group>
  );
}

/** Two-part capsule, 1 unit long, lying along x. */
export function Capsule({ a, b, ...rest }: ThreeElements["group"] & { a: THREE.Material; b: THREE.Material }) {
  return (
    <group {...rest} >
      <group rotation-z={Math.PI / 2}>
        <mesh material={a} position-y={0.16} castShadow receiveShadow><capsuleGeometry args={[0.18, 0.32, 12, 32]} /></mesh>
        <mesh material={b} position-y={-0.16} castShadow receiveShadow><capsuleGeometry args={[0.192, 0.3, 12, 32]} /></mesh>
      </group>
    </group>
  );
}

/** Machine screw, 1 unit long, standing on its tip. */
export function Screw({ material, ...rest }: ThreeElements["group"] & { material: THREE.Material }) {
  const thread = useOwned(() => {
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= 260; i++) {
      const t = i / 260, a = t * Math.PI * 2 * 11;
      const r = 0.105 * Math.min(1, t * 6 + 0.15);
      points.push(new THREE.Vector3(Math.cos(a) * r, 0.04 + t * 0.62, Math.sin(a) * r));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 420, 0.017, 6);
  });
  return (
    <group {...rest}>
      <Rod r={0.095} h={0.7} material={material} position-y={0.43} />
      <Rod r={0.02} top={0.095} h={0.12} material={material} position-y={0.04} />
      <mesh geometry={thread} material={material} castShadow />
      <Rod r={0.1} top={0.23} h={0.1} material={material} position-y={0.82} />
      <mesh material={material} position-y={0.86} scale-y={0.42} castShadow>
        <sphereGeometry args={[0.23, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
    </group>
  );
}

/* ---- placement --------------------------------------------------------- */

const DISTANCE = 9;
const HALF_FOV = (17.5 * Math.PI) / 180;

/**
 * Stands a model in its slot. `box` is half the model's width and height in its
 * own units; it is scaled to fit whichever side of the slot is tighter.
 */
export function ModelFrame({
  id, box = [1, 1], pose = [0.3, -0.45], turnWithScroll = 0.7, children,
}: {
  id: string;
  box?: [number, number];
  /** Resting pitch and yaw. */
  pose?: [number, number];
  turnWithScroll?: number;
  children: ReactNode;
}) {
  const group = useRef<THREE.Group>(null!);
  const lean = useRef({ x: 0, y: 0 });
  const work = useMemo(() => ({ e: new THREE.Euler(), q: new THREE.Quaternion() }), []);

  useFrame(({ camera, clock }, rawDelta) => {
    const g = group.current;
    const slot = slots.get(id);
    if (!slot) {
      g.visible = false;
      return;
    }
    const r = slot.el.getBoundingClientRect();
    const H = window.innerHeight;
    slot.active = r.bottom > -H * 0.1 && r.top < H * 1.1;
    g.visible = slot.active;
    if (!slot.active) return;

    const dt = Math.min(rawDelta, 1 / 20);
    const live = stage.reducedMotion ? 0 : 1;
    const unit = (2 * DISTANCE * Math.tan(HALF_FOV)) / H; // world units per CSS pixel at this depth
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    g.position
      .set((cx - window.innerWidth / 2) * unit, -(cy - H / 2) * unit, -DISTANCE)
      .applyQuaternion(camera.quaternion)
      .add(camera.position);

    if (!slot.dragging) {
      slot.spin += slot.spinSpeed * dt * 0.5;
      slot.spinSpeed *= Math.exp(-2.2 * dt);
      slot.pitch = THREE.MathUtils.damp(slot.pitch, 0, 1.2, dt);
    }
    const l = lean.current;
    l.x = THREE.MathUtils.damp(l.x, slot.over ? -slot.py * 0.1 * live : 0, 3, dt);
    l.y = THREE.MathUtils.damp(l.y, slot.over ? slot.px * 0.16 * live : 0, 3, dt);

    const offset = cy / H - 0.5; // 0 when centred on screen
    if (Math.abs(offset) < 0.4) stage.lightSide = cx < window.innerWidth * 0.45 ? 1 : -1;
    work.e.set(
      pose[0] + slot.pitch + l.x + stage.velocity * 0.12,
      pose[1] + slot.spin + l.y + (offset * turnWithScroll + Math.sin(clock.elapsedTime * 0.35) * 0.05) * live,
      0,
    );
    g.quaternion.copy(camera.quaternion).multiply(work.q.setFromEuler(work.e));
    g.scale.setScalar(Math.min((r.width * unit) / (2 * box[0]), (r.height * unit) / (2 * box[1])));
  });

  return <group ref={group} visible={false}>{children}</group>;
}

/** useFrame that only runs while the model is on screen. */
export function useModelFrame(id: string, step: (dt: number, time: number, slot: Slot) => void) {
  useFrame(({ clock }, rawDelta) => {
    const slot = slots.get(id);
    if (slot?.active) step(Math.min(rawDelta, 1 / 20), clock.elapsedTime, slot);
  });
}

export const damp = THREE.MathUtils.damp;
