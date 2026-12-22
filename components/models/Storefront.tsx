"use client";

import { useRef, type ReactNode } from "react";
import * as THREE from "three";
import { play } from "@/lib/play";
import { Box, damp, makeTexture, ModelFrame, Ring, Rod, useMaterials, useModelFrame, useOwned } from "./kit";

type Place = { x: number; y: number; w: number; h: number; z: number };
type Visitor = typeof play.landing;

/** Block positions on the screen, one arrangement per visitor. */
const layouts: Record<Visitor, Place[]> = {
  //         banner                                    mug                                       headphones                                 bag                                       watch                                      button
  new:       [{ x: 0, y: 0.34, w: 1.7, h: 0.36, z: 0.1 }, { x: -0.64, y: -0.2, w: 0.38, h: 0.5, z: 0.14 }, { x: -0.21, y: -0.2, w: 0.38, h: 0.5, z: 0.14 }, { x: 0.22, y: -0.2, w: 0.38, h: 0.5, z: 0.14 }, { x: 0.65, y: -0.2, w: 0.38, h: 0.5, z: 0.14 }, { x: 0.6, y: 0.34, w: 0.34, h: 0.12, z: 0.2 }],
  bargain:   [{ x: -0.42, y: 0.42, w: 0.84, h: 0.2, z: 0.08 }, { x: 0.43, y: 0.02, w: 0.8, h: 0.98, z: 0.24 }, { x: -0.64, y: 0, w: 0.38, h: 0.5, z: 0.12 }, { x: -0.21, y: 0, w: 0.38, h: 0.5, z: 0.12 }, { x: -0.64, y: -0.4, w: 0.38, h: 0.2, z: 0.08 }, { x: -0.21, y: -0.4, w: 0.38, h: 0.2, z: 0.16 }],
  returning: [{ x: 0.53, y: -0.38, w: 0.62, h: 0.2, z: 0.08 }, { x: 0.36, y: 0.24, w: 0.28, h: 0.4, z: 0.1 }, { x: -0.4, y: 0.05, w: 0.88, h: 0.92, z: 0.26 }, { x: 0.7, y: 0.24, w: 0.28, h: 0.4, z: 0.1 }, { x: 0.53, y: -0.12, w: 0.62, h: 0.24, z: 0.12 }, { x: -0.4, y: -0.47, w: 0.44, h: 0.12, z: 0.34 }],
};

/**
 * Landing page generator: the same six blocks, rebuilt for whoever is visiting.
 * The product they are likeliest to want comes forward.
 */
export function Storefront() {
  const m = useMaterials();
  const blocks = useRef<(THREE.Group | null)[]>([]);
  const goods = useRef<(THREE.Group | null)[]>([]);
  const now = useRef<Place[]>(layouts.new.map((p) => ({ ...p })));
  const display = useOwned(() => makeTexture(1024, 640, (g) => {
    g.fillStyle = "#f7f6ea";
    g.fillRect(0, 0, 1024, 640);
    g.fillStyle = "#e4e2cf";
    g.fillRect(0, 0, 1024, 46);
    ["#d9a520", "#7c8a35", "#4f5a24"].forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath(); g.arc(28 + i * 32, 23, 9, 0, 7); g.fill();
    });
    g.fillStyle = "#fff";
    g.beginPath(); g.roundRect(140, 9, 700, 28, 14); g.fill();
  }));

  useModelFrame("landing", (dt, t) => {
    const goal = layouts[play.landing];
    now.current.forEach((p, i) => {
      const to = goal[i];
      // Each block has its own pace, so they pass one another instead of sliding in step.
      const rate = 3.4 + ((i * 7) % 5) * 0.5;
      (Object.keys(p) as (keyof Place)[]).forEach((k) => (p[k] = damp(p[k], to[k], rate, dt)));
      const moving = Math.abs(to.x - p.x) + Math.abs(to.w - p.w) + Math.abs(to.y - p.y);
      const g = blocks.current[i];
      if (!g) return;
      g.position.set(p.x, p.y, p.z + moving * 0.35 + Math.sin(t * 1.2 + i) * 0.008);
      g.rotation.y = moving * 0.5 * (i % 2 ? 1 : -1);
      g.children[0].scale.set(p.w, p.h, 1);
      const item = goods.current[i];
      if (item) {
        const s = Math.min(p.w, p.h) * 0.92;
        item.scale.setScalar(s);
        item.rotation.y = t * 0.6 + i;
        item.position.z = 0.06 + s * 0.26;
      }
    });
  });

  const products: Record<number, ReactNode> = {
    1: <>{/* mug */}
      <Rod r={0.25} top={0.28} h={0.52} material={m.gold} />
      <Rod r={0.24} h={0.02} material={m.deep} position-y={0.255} />
      <Ring r={0.15} tube={0.035} material={m.gold} position={[0.31, 0.01, 0]} /></>,
    2: <>{/* headphones */}
      <Ring r={0.3} tube={0.035} arc={Math.PI} material={m.olive} position-y={0.02} />
      {[-0.3, 0.3].map((x) => (
        <group key={x} position={[x, -0.06, 0]}>
          <Rod r={0.15} h={0.09} material={m.gold} rotation-z={Math.PI / 2} />
          <Ring r={0.11} tube={0.045} material={m.deep} position-x={-Math.sign(x) * 0.06} rotation-y={Math.PI / 2} />
        </group>
      ))}</>,
    3: <>{/* bag */}
      <Box size={[0.56, 0.46, 0.22]} radius={0.06} material={m.olive} position-y={-0.09} />
      <Ring r={0.15} tube={0.02} arc={Math.PI} material={m.gold} position-y={0.13} />
      <Box size={[0.08, 0.07, 0.03]} material={m.gold} position={[0, -0.03, 0.115]} /></>,
    4: <>{/* watch */}
      <Box size={[0.2, 0.72, 0.05]} radius={0.024} material={m.olive} />
      <Rod r={0.21} h={0.1} material={m.gold} rotation-x={Math.PI / 2} />
      <Rod r={0.17} h={0.11} material={m.white} rotation-x={Math.PI / 2} />
      <Box size={[0.018, 0.12, 0.012]} radius={0.004} material={m.deep} position={[0, 0.05, 0.06]} />
      <Box size={[0.09, 0.018, 0.012]} radius={0.004} material={m.deep} position={[0.04, 0, 0.06]} /></>,
  };

  return (
    <ModelFrame id="landing" box={[1.5, 1.16]} pose={[0.2, -0.42]}>
      {/* laptop */}
      <group position={[0, 0.16, -0.25]} rotation-x={-0.1}>
        <Box size={[2.08, 1.36, 0.06]} radius={0.028} material={m.deep} />
        <mesh position-z={0.0315} receiveShadow>
          <planeGeometry args={[1.98, 1.25]} />
          <meshStandardMaterial map={display} roughness={0.6} envMapIntensity={0.6} />
        </mesh>
        {/* page blocks */}
        <group position={[0, -0.04, 0]}>
          {layouts.new.map((_, i) => (
            <group key={i} ref={(g) => { blocks.current[i] = g; }}>
              <Box size={[1, 1, 0.05]} radius={0.024} material={i === 0 ? m.olive : i === 5 ? m.gold : m.white} />
              {products[i] && <group ref={(g) => { goods.current[i] = g; }}>{products[i]}</group>}
            </group>
          ))}
        </group>
      </group>
      <group position={[0, -0.6, 0.42]}>
        <Box size={[2.08, 0.07, 1.3]} radius={0.032} material={m.white} />
        <Box size={[1.8, 0.012, 0.56]} radius={0.005} material={m.deep} position={[0, 0.034, -0.24]} />
        {Array.from({ length: 48 }, (_, i) => (
          <Box key={i} size={[0.125, 0.02, 0.11]} radius={0.008} material={i % 17 === 5 ? m.gold : m.olive}
            position={[-0.815 + (i % 12) * 0.148, 0.045, -0.44 + Math.floor(i / 12) * 0.135]} />
        ))}
        <Box size={[0.6, 0.008, 0.36]} radius={0.003} material={m.steel} position={[0, 0.036, 0.36]} />
      </group>
      <Rod r={0.03} h={1.9} material={m.steel} position={[0, -0.57, -0.24]} rotation-z={Math.PI / 2} />
    </ModelFrame>
  );
}
