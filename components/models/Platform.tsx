"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { play } from "@/lib/play";
import { Ball, Box, damp, ModelFrame, Pipe, Rod, useMaterials, useModelFrame, useOwned } from "./kit";

const MAX = 220;
const W = 1.28, D = 0.62; // half extents people can walk in

/** The region of interest, on the platform floor (x, z). */
const region: [number, number][] = [[-0.62, -0.28], [0.34, -0.42], [0.74, 0.12], [0.2, 0.5], [-0.5, 0.36]];

function inside(x: number, z: number) {
  let hit = false;
  for (let i = 0, j = region.length - 1; i < region.length; j = i++) {
    const [xi, zi] = region[i], [xj, zj] = region[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
}

/**
 * Crowd counting: people cross a station platform under a camera. Anyone inside
 * the marked region turns gold, and the count on the page is that real number.
 */
export function Platform() {
  const m = useMaterials();
  const bodies = useRef<THREE.InstancedMesh>(null!);
  const heads = useRef<THREE.InstancedMesh>(null!);
  const train = useRef<THREE.Group>(null!);
  const scratch = useMemo(() => ({
    o: new THREE.Object3D(), off: new THREE.Color("#6c7a31"), on: new THREE.Color("#f0b11e"), c: new THREE.Color(),
  }), []);
  const people = useMemo(() => Array.from({ length: MAX }, (_, i) => {
    const r = (n: number) => { const s = Math.sin((i + 1) * n) * 43758.5453; return s - Math.floor(s); };
    return {
      x: (r(12.9) * 2 - 1) * W, z: (r(78.2) * 2 - 1) * D,
      tx: (r(39.4) * 2 - 1) * W, tz: (r(93.7) * 2 - 1) * D,
      speed: 0.09 + r(27.1) * 0.12, tall: 0.86 + r(54.3) * 0.28, face: 0, glow: 0, size: 0, phase: r(61.7) * 6.28,
    };
  }), []);
  const floor = useOwned(() => {
    const s = new THREE.Shape(region.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ShapeGeometry(s);
    g.rotateX(-Math.PI / 2);
    return g;
  });
  const coat = useOwned(() => new THREE.MeshPhysicalMaterial({ roughness: 0.55, clearcoat: 0.3, envMapIntensity: 0.8 }));

  useModelFrame("crowd", (dt, t) => {
    const { o, off, on, c } = scratch;
    let count = 0;
    people.forEach((p, i) => {
      const present = i < play.crowd;
      p.size = damp(p.size, present ? 1 : 0, 6, dt);
      const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz);
      if (d < 0.05) {
        p.tx = (Math.random() * 2 - 1) * W;
        p.tz = (Math.random() * 2 - 1) * D;
      } else {
        p.x += (dx / d) * p.speed * dt;
        p.z += (dz / d) * p.speed * dt;
        p.face = Math.atan2(dx, dz);
      }
      const isIn = present && inside(p.x, p.z);
      if (isIn) count++;
      p.glow = damp(p.glow, isIn ? 1 : 0, 9, dt);
      const s = Math.max(0.0001, p.size);
      const step = Math.abs(Math.sin(t * p.speed * 55 + p.phase)) * 0.009;
      o.rotation.set(0.06, p.face, Math.sin(t * p.speed * 55 + p.phase) * 0.05);
      o.scale.set(s, s * p.tall, s * 0.72);
      o.position.set(p.x, -0.5 + 0.088 * p.tall * s + step, p.z);
      o.updateMatrix();
      bodies.current.setMatrixAt(i, o.matrix);
      o.scale.setScalar(s);
      o.position.y = -0.5 + (0.176 * p.tall + 0.022) * s + step;
      o.updateMatrix();
      heads.current.setMatrixAt(i, o.matrix);
      c.copy(off).lerp(on, p.glow);
      bodies.current.setColorAt(i, c);
    });
    bodies.current.instanceMatrix.needsUpdate = true;
    heads.current.instanceMatrix.needsUpdate = true;
    if (bodies.current.instanceColor) bodies.current.instanceColor.needsUpdate = true;
    play.crowdInside = count;

    // The train glides in, waits, and leaves.
    const k = (t % 16) / 16;
    const inn = 1 - (1 - Math.min(1, k / 0.25)) ** 3;
    const out = Math.max(0, (k - 0.75) / 0.25) ** 3;
    train.current.position.x = -0.35 * (1 - inn) + 0.35 * out;
  });

  return (
    <ModelFrame id="crowd" box={[1.62, 1.06]} pose={[0.52, 0.4]}>
      {/* platform */}
      <Box size={[2.9, 0.16, 1.5]} radius={0.04} material={m.white} position-y={-0.58} />
      <Box size={[2.88, 0.012, 0.05]} radius={0.005} material={m.gold} position={[0, -0.497, -0.68]} />
      <Box size={[3, 0.1, 2.3]} radius={0.04} material={m.olive} position={[0, -0.72, -0.35]} />
      {[-0.93, -1.27].map((z) => <Box key={z} size={[3, 0.03, 0.03]} radius={0.01} material={m.steel} position={[0, -0.655, z]} />)}

      {/* train */}
      <group ref={train} position={[0, 0, -1.1]}>
        <Box size={[2.6, 0.62, 0.5]} radius={0.12} material={m.white} position-y={-0.27} />
        <Box size={[2.61, 0.07, 0.505]} radius={0.02} material={m.gold} position-y={-0.45} />
        <Box size={[2.4, 0.05, 0.36]} radius={0.02} material={m.olive} position-y={0.05} />
        {[-1.02, -0.62, -0.02, 0.38, 0.98].map((x) => (
          <Box key={x} size={[0.3, 0.2, 0.02]} radius={0.03} material={m.deep} position={[x, -0.17, 0.246]} />
        ))}
        {[-0.32, 0.68].map((x) => (
          <group key={x} position={[x, -0.27, 0.248]}>
            <Box size={[0.12, 0.44, 0.02]} radius={0.02} material={m.olive} position-x={-0.064} />
            <Box size={[0.12, 0.44, 0.02]} radius={0.02} material={m.olive} position-x={0.064} />
          </group>
        ))}
      </group>

      {/* canopy and camera */}
      {[-1.2, 1.2].map((x) => <Rod key={x} r={0.03} h={1.1} material={m.deep} position={[x, 0.04, 0.62]} />)}
      <Pipe material={m.deep} r={0.024} points={[[-1.2, 0.58, 0.62], [-0.9, 0.78, 0.5], [-0.5, 0.8, 0.3]]} />
      <group position={[-0.45, 0.76, 0.27]} rotation={[0.95, 0.5, 0]}>
        <Box size={[0.15, 0.14, 0.3]} radius={0.04} material={m.white} />
        <Rod r={0.055} h={0.07} material={m.deep} position-z={0.17} rotation-x={Math.PI / 2} />
        <Ball r={0.04} material={m.gold} position-z={0.2} />
      </group>
      <group position={[1.2, 0.5, 0.62]}>
        <Box size={[0.5, 0.2, 0.05]} material={m.olive} position-x={-0.2} />
        {[-0.34, -0.2, -0.06].map((x) => <Rod key={x} r={0.035} h={0.012} material={m.light} position={[x, 0, 0.028]} rotation-x={Math.PI / 2} />)}
      </group>

      {/* region of interest */}
      <mesh geometry={floor} material={m.beam} position-y={-0.494} />
      {region.map(([x, z], i) => {
        const [nx, nz] = region[(i + 1) % region.length];
        const len = Math.hypot(nx - x, nz - z);
        return (
          <group key={i}>
            <Box size={[len, 0.014, 0.018]} radius={0.004} material={m.gold}
              position={[(x + nx) / 2, -0.49, (z + nz) / 2]} rotation-y={-Math.atan2(nz - z, nx - x)} />
            <Rod r={0.03} h={0.03} material={m.gold} position={[x, -0.487, z]} />
          </group>
        );
      })}

      {/* people */}
      <instancedMesh ref={bodies} args={[undefined, undefined, MAX]} material={coat} castShadow receiveShadow frustumCulled={false}>
        <capsuleGeometry args={[0.032, 0.11, 6, 12]} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, MAX]} material={m.white} castShadow frustumCulled={false}>
        <sphereGeometry args={[0.027, 14, 10]} />
      </instancedMesh>
    </ModelFrame>
  );
}
