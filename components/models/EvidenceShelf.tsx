"use client";

import { useRef } from "react";
import * as THREE from "three";
import { play } from "@/lib/play";
import { Ball, Bottle, Box, Capsule, damp, makeTexture, ModelFrame, Nut, Ring, Rod, Screw, useMaterials, useModelFrame, useOwned } from "./kit";

const PITCH = 0.47;
const cells = Array.from({ length: 9 }, (_, i) => ({
  x: ((i % 3) - 1) * PITCH, y: (1 - Math.floor(i / 3)) * PITCH + 0.12,
  kind: (["bottle", "nut", "capsule", "screw", "bottle", "nut", "capsule", "screw", "bottle"] as const)[i],
}));
const picks = [0, 4, 8]; // the bottles: the parts that look like the query

const ease = (a: number, b: number, t: number) => THREE.MathUtils.smoothstep(t, a, b);

/**
 * TrustRAG: a damaged bottle is the question. The shelf finds the three parts
 * that look like it, hands them over, and a written report rises from the desk.
 */
export function EvidenceShelf() {
  const m = useMaterials();
  const found = useRef<(THREE.Group | null)[]>([]);
  const pulses = useRef<THREE.Group>(null!);
  const report = useRef<THREE.Group>(null!);
  const query = useRef<THREE.Group>(null!);
  const scan = useRef<THREE.Mesh>(null!);
  const state = useRef({ seen: 0, t: 0 });
  const page = useOwned(() => makeTexture(512, 700, (g) => {
    g.fillStyle = "#fbfaf2";
    g.fillRect(0, 0, 512, 700);
    g.fillStyle = "#3d4719";
    g.font = "800 46px 'Archivo Variable', Arial, sans-serif";
    g.fillText("Defect report", 44, 86);
    const row = (y: number, w: number, c = "#b9bba6") => {
      g.fillStyle = c;
      g.fillRect(44, y, w, 15);
    };
    [140, 172, 204].forEach((y, i) => row(y, [420, 390, 250][i]));
    [0, 1, 2].forEach((i) => {
      g.fillStyle = ["#d9a520", "#7c8a35", "#4f5a24"][i];
      g.beginPath();
      g.roundRect(44 + i * 146, 254, 128, 128, 14);
      g.fill();
      g.fillStyle = "#fbfaf2";
      g.font = "800 60px 'Archivo Variable', Arial, sans-serif";
      g.fillText(String(i + 1), 90 + i * 146, 340);
    });
    [432, 464, 496, 528, 560].forEach((y, i) => {
      row(y, [360, 400, 330, 380, 220][i]);
      if (i % 2 === 0) row(y, 0), (g.fillStyle = "#d9a520"), g.fillRect([414, 0, 384, 0, 274][i], y - 3, 26, 21);
    });
  }));

  useModelFrame("trustrag", (dt, time) => {
    const s = state.current;
    if (play.trustrag !== s.seen) {
      s.seen = play.trustrag;
      s.t = 0;
    }
    s.t += dt;
    if (s.t > 13) s.t = 0; // runs again by itself
    const t = s.t;
    const back = 1 - ease(11.6, 12.8, t);

    scan.current.position.y = -0.62 + (Math.sin(time * 2.4) * 0.5 + 0.5) * 0.72;
    scan.current.visible = t < 2.4;
    query.current.rotation.y = time * 0.4;

    picks.forEach((cell, i) => {
      const g = found.current[i];
      if (!g) return;
      const k = ease(1.8 + i * 0.35, 3.4 + i * 0.35, t) * back;
      const from = cells[cell];
      const arc = Math.sin(k * Math.PI);
      g.position.set(
        THREE.MathUtils.lerp(from.x + 0.42, -0.12 + i * 0.34, k),
        THREE.MathUtils.lerp(from.y - 0.17, -0.66, k) + arc * 0.16,
        THREE.MathUtils.lerp(-0.4, 0.52 - i * 0.05, k) + arc * 0.3,
      );
      g.rotation.y = k * Math.PI * 2;
    });

    pulses.current.children.forEach((c, i) => {
      const k = (time * 0.5 + i / 9) % 1;
      const to = picks[i % 3];
      c.visible = t > 0.6 && t < 3.6;
      c.position.set(
        THREE.MathUtils.lerp(-0.82, cells[to].x + 0.42, k),
        THREE.MathUtils.lerp(-0.2, cells[to].y, k) + Math.sin(k * Math.PI) * 0.35,
        THREE.MathUtils.lerp(0.35, -0.3, k) + Math.sin(k * Math.PI) * 0.4,
      );
    });

    const up = ease(4.6, 6, t) * back;
    report.current.position.y = damp(report.current.position.y, -1.05 + up * 0.82, 8, dt);
    report.current.visible = up > 0.01;
    report.current.rotation.x = -0.12 + Math.sin(time) * 0.02;
  });

  const part = (kind: (typeof cells)[number]["kind"], i: number) => {
    if (kind === "nut") return <Nut material={i % 2 ? m.steel : m.brass} scale={0.3} rotation-x={1.1} />;
    if (kind === "capsule") return <Capsule a={m.white} b={m.gold} scale={0.32} rotation-z={0.5} />;
    if (kind === "screw") return <Screw material={m.steel} scale={0.34} position-y={-0.17} />;
    return null;
  };

  return (
    <ModelFrame id="trustrag" box={[1.42, 1.12]} pose={[0.2, -0.35]}>
      {/* desk */}
      <Box size={[2.5, 0.09, 1.5]} radius={0.04} material={m.white} position={[0, -0.74, 0.1]} />
      <Box size={[2.52, 0.025, 1.52]} radius={0.01} material={m.gold} position={[0, -0.8, 0.1]} />

      {/* shelf */}
      <group position={[0.42, 0, -0.45]}>
        <Box size={[1.52, 1.52, 0.04]} material={m.deep} position={[0, 0.12, -0.17]} />
        {[-1.5, -0.5, 0.5, 1.5].map((k) => (
          <group key={k}>
            <Box size={[0.035, 1.5, 0.36]} radius={0.012} material={m.white} position={[k * PITCH, 0.12, 0]} />
            <Box size={[1.5, 0.035, 0.36]} radius={0.012} material={m.white} position={[0, 0.12 + k * PITCH, 0]} />
          </group>
        ))}
        {cells.map((c, i) => <group key={i} position={[c.x, c.y, 0.02]}>{part(c.kind, i)}</group>)}
      </group>

      {/* the three that match */}
      {picks.map((c, i) => (
        <group key={c} ref={(g) => { found.current[i] = g; }}>
          <Bottle material={i === 1 ? m.brass : m.gold} cap={m.white} scale={0.37} />
        </group>
      ))}

      {/* the question */}
      <Rod r={0.34} h={0.07} material={m.olive} position={[-0.84, -0.67, 0.25]} sides={64} />
      <Ring r={0.34} tube={0.014} material={m.gold} position={[-0.84, -0.635, 0.25]} rotation-x={Math.PI / 2} />
      <group ref={query} position={[-0.84, -0.63, 0.25]}>
        <Bottle material={m.gold} cap={m.white} scale={0.95} />
        {[0, 0.5, -0.45].map((a) => (
          <mesh key={a} material={m.ember} position={[Math.sin(a * 0.5) * 0.206, 0.3 + a * 0.09, 0.2]} rotation-z={a * 2 + 0.4}>
            <capsuleGeometry args={[0.009, 0.14, 4, 8]} />
          </mesh>
        ))}
      </group>
      <mesh ref={scan} material={m.beam} position={[-0.84, 0, 0.25]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.2, 0.36, 64]} />
      </mesh>

      <group ref={pulses}>
        {Array.from({ length: 9 }, (_, i) => <Ball key={i} r={0.022} material={m.light} />)}
      </group>

      {/* the answer */}
      <group ref={report} position={[-0.42, -1, 0.02]}>
        <Box size={[0.66, 0.9, 0.025]} radius={0.012} material={m.white} position-y={0.45} />
        <mesh position={[0, 0.45, 0.0145]}>
          <planeGeometry args={[0.63, 0.861]} />
          <meshStandardMaterial map={page} roughness={0.8} />
        </mesh>
      </group>
    </ModelFrame>
  );
}
