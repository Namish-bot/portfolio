"use client";

import { useRef } from "react";
import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { languages, tools } from "@/lib/content";
import { logos } from "@/lib/logos";
import { play } from "@/lib/play";
import { Box, damp, ModelFrame, Pipe, Rod, useMaterials, useModelFrame, useOwned } from "./kit";

const keys = [...languages, ...tools].map((k, i) => ({ ...k, col: i % 6, row: Math.floor(i / 6) }));
const PITCH = 0.5;

/** A keycap: tapered sides and a shallow dish on top. */
function capGeometry() {
  const g = new RoundedBoxGeometry(0.45, 0.26, 0.45, 6, 0.05);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const up = (y + 0.13) / 0.26;
    const taper = 1 - up * 0.17;
    const dish = up > 0.9 ? (1 - Math.min(1, (x * x + z * z) / 0.045)) * 0.014 : 0;
    p.setXYZ(i, x * taper, y - dish, z * taper);
  }
  g.computeVertexNormals();
  return g;
}

function logoGeometry(path: string) {
  const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${path}"/></svg>`);
  const shapes = paths.flatMap((p) => p.toShapes());
  const g = new THREE.ExtrudeGeometry(shapes, {
    depth: 2.2, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.3, bevelSegments: 2, curveSegments: 10,
  });
  g.center();
  // SVG's y points down; laying it flat this way also puts it the right way round.
  g.rotateX(Math.PI / 2);
  g.scale(0.0098, 0.0098, 0.0098);
  return g;
}

function Key({ index }: { index: number }) {
  const m = useMaterials();
  const k = keys[index];
  const group = useRef<THREE.Group>(null!);
  const hover = useRef(false);
  const down = useRef(0);
  const cap = useOwned(capGeometry);
  const logo = useOwned(() => logoGeometry(logos[k.id]));
  const [body, mark] = ([[m.white, m.olive], [m.olive, m.white], [m.gold, m.deep]] as const)[(k.col + k.row) % 3];

  useModelFrame("keys", (dt) => {
    const chosen = play.key === k.id;
    down.current = Math.max(0, down.current - dt * 4);
    const y = (chosen ? 0.07 : hover.current ? -0.025 : 0) - down.current * 0.11;
    group.current.position.y = damp(group.current.position.y, y, 16, dt);
    group.current.rotation.x = damp(group.current.rotation.x, chosen ? 0.12 : 0, 8, dt);
  });

  return (
    <group position={[(k.col - 2.5) * PITCH, 0.2, (k.row - 0.5) * PITCH]}>
      <group
        ref={group}
        onPointerOver={() => (hover.current = true)}
        onPointerOut={() => (hover.current = false)}
        onPointerDown={(e) => {
          e.stopPropagation();
          down.current = 1;
          play.key = k.id;
          window.dispatchEvent(new CustomEvent("key-chosen", { detail: k.id }));
        }}
      >
        <mesh geometry={cap} material={body} castShadow receiveShadow />
        <mesh geometry={logo} material={mark} position-y={0.129} castShadow receiveShadow />
      </group>
      <Rod r={0.05} h={0.12} material={m.gold} position-y={-0.14} />
    </group>
  );
}

/** Languages on the back row, tools on the front. Press one to read about it. */
export function Keyboard() {
  const m = useMaterials();
  return (
    <ModelFrame id="keys" box={[1.78, 0.86]} pose={[0.98, 0]} turnWithScroll={0.25}>
      <Box size={[3.24, 0.2, 1.24]} radius={0.09} material={m.deep} position-y={-0.03} />
      <Box size={[3.3, 0.05, 1.3]} radius={0.024} material={m.gold} position-y={-0.1} />
      {keys.map((k, i) => <Key key={k.id} index={i} />)}
      <Pipe material={m.olive} r={0.028} points={[[0.9, -0.03, -0.6], [0.92, -0.03, -0.85], [1.15, -0.03, -1], [1.7, -0.03, -1.04]]} />
    </ModelFrame>
  );
}
