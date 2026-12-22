"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { play } from "@/lib/play";
import { Ball, Box, damp, ModelFrame, Ring, Rod, useMaterials, useModelFrame, useOwned, type Materials } from "./kit";

const gaits = {
  stand: { hip: 0.02, knee: 0.03, arm: 0.03, elbow: 0.18, pace: 1.6, lean: 0, bounce: 0.002, belt: 0 },
  walk:  { hip: 0.46, knee: 0.75, arm: 0.42, elbow: 0.35, pace: 5.2, lean: 0.04, bounce: 0.014, belt: 0.5 },
  run:   { hip: 0.86, knee: 1.55, arm: 0.85, elbow: 1.5, pace: 9.6, lean: 0.2, bounce: 0.045, belt: 1.35 },
};
const SAMPLES = 150;
const SLATS = 22;

function Limb({ upper, lower, r, m, foot, bind }: {
  upper: number; lower: number; r: number; m: Materials; foot?: boolean;
  bind: (part: "root" | "joint", g: THREE.Group | null) => void;
}) {
  return (
    <group ref={(g) => bind("root", g)}>
      <Ball r={r * 1.18} material={m.gold} />
      <mesh material={m.white} position-y={-upper / 2} castShadow receiveShadow>
        <capsuleGeometry args={[r, upper - r * 1.6, 8, 20]} />
      </mesh>
      <group ref={(g) => bind("joint", g)} position-y={-upper}>
        <Ball r={r * 0.98} material={m.gold} />
        <mesh material={m.olive} position-y={-lower / 2} castShadow receiveShadow>
          <capsuleGeometry args={[r * 0.78, lower - r * 1.4, 8, 20]} />
        </mesh>
        {foot
          ? <Box size={[r * 1.7, r * 1.1, r * 4]} radius={r * 0.5} material={m.white} position={[0, -lower - r * 0.2, r * 1.1]} />
          : <Ball r={r * 1.05} material={m.white} position-y={-lower - r * 0.3} />}
      </group>
    </group>
  );
}

/**
 * Activity recognition: a jointed figure on a treadmill with a sensor at the
 * waist. The ribbon behind it is that sensor's movement, drawn live.
 */
export function Runner() {
  const m = useMaterials();
  const joints = useRef<Record<string, THREE.Group | null>>({});
  const body = useRef<THREE.Group>(null!);
  const slats = useRef<THREE.InstancedMesh>(null!);
  const sensor = useRef<THREE.Mesh>(null!);
  const live = useRef({ ...gaits.walk, phase: 0, belt: 0, run: 0 });
  const history = useMemo(() => new Float32Array(SAMPLES), []);
  const clockIn = useRef(0);
  const work = useMemo(() => new THREE.Object3D(), []);

  // A flat ribbon whose height is rewritten from the sensor history.
  const ribbon = useOwned(() => {
    const g = new THREE.PlaneGeometry(1.75, 0.05, SAMPLES - 1, 1);
    (g.attributes.position as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    return g;
  });

  const bind = (name: string) => (part: "root" | "joint", g: THREE.Group | null) => {
    joints.current[`${name}.${part}`] = g;
  };

  useModelFrame("activity", (dt, t) => {
    const s = live.current;
    const goal = gaits[play.activity];
    (Object.keys(goal) as (keyof typeof goal)[]).forEach((k) => {
      s[k] = damp(s[k], goal[k], 3.5, dt);
    });
    s.phase += dt * s.pace;
    const j = joints.current;
    for (const [side, offset] of [["L", 0], ["R", Math.PI]] as const) {
      const a = s.phase + offset;
      j[`leg${side}.root`]!.rotation.x = -Math.sin(a) * s.hip - s.lean * 0.6;
      j[`leg${side}.joint`]!.rotation.x = Math.max(0.04, Math.sin(a - 1.15) * 0.5 + 0.5) * s.knee;
      j[`arm${side}.root`]!.rotation.x = Math.sin(a) * s.arm;
      j[`arm${side}.root`]!.rotation.z = (side === "L" ? 1 : -1) * 0.1;
      j[`arm${side}.joint`]!.rotation.x = -s.elbow - Math.sin(a) * s.arm * 0.25;
    }
    const lift = Math.abs(Math.sin(s.phase)) * s.bounce;
    body.current.position.y = 0.03 + lift;
    body.current.rotation.x = s.lean;
    body.current.rotation.y = Math.sin(s.phase) * s.arm * 0.12;
    sensor.current.scale.setScalar(1 + Math.max(0, Math.sin(s.phase * 2)) * 0.25);

    // Sample at a fixed rate, so the trace looks the same at any frame rate.
    clockIn.current += dt;
    while (clockIn.current > 1 / 60) {
      clockIn.current -= 1 / 60;
      history.copyWithin(0, 1);
      const a = s.phase - clockIn.current * s.pace; // the phase at this sample, not at this frame
      history[SAMPLES - 1] =
        Math.sin(a * 2) * s.bounce * 5.2 + Math.sin(a * 4.3) * s.bounce * 1.6
        + Math.sin((t - clockIn.current) * 9) * 0.004;
    }
    const p = ribbon.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < SAMPLES; i++) {
      p.setY(i, history[i] + 0.026);
      p.setY(i + SAMPLES, history[i] - 0.026);
      const bend = -((i / (SAMPLES - 1) - 0.5) ** 2) * -0.5;
      p.setZ(i, bend);
      p.setZ(i + SAMPLES, bend);
    }
    p.needsUpdate = true;

    s.run = (s.run + dt * s.belt) % (1.7 / SLATS);
    for (let i = 0; i < SLATS; i++) {
      work.position.set(0, -0.876, 0.85 - (i / SLATS) * 1.7 - s.run);
      work.updateMatrix();
      slats.current.setMatrixAt(i, work.matrix);
    }
    slats.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <ModelFrame id="activity" box={[1.36, 1.14]} pose={[0.12, 0.95]}>
      {/* treadmill */}
      <Box size={[0.86, 0.13, 1.9]} radius={0.05} material={m.deep} position-y={-0.95} />
      {[-0.39, 0.39].map((x) => <Box key={x} size={[0.09, 0.05, 1.86]} radius={0.02} material={m.white} position={[x, -0.87, 0]} />)}
      <instancedMesh ref={slats} args={[undefined, undefined, SLATS]} material={m.rubber} receiveShadow frustumCulled={false}>
        <boxGeometry args={[0.66, 0.012, 0.062]} />
      </instancedMesh>
      {[-0.4, 0.4].map((x) => (
        <group key={x}>
          <Rod r={0.032} h={1.02} material={m.white} position={[x, -0.4, 0.82]} rotation-x={0.1} />
          <Rod r={0.026} h={0.5} material={m.gold} position={[x, 0, 0.66]} rotation-x={Math.PI / 2} />
        </group>
      ))}
      <Box size={[0.86, 0.26, 0.07]} radius={0.03} material={m.olive} position={[0, 0.14, 0.88]} rotation-x={-0.35} />
      <Box size={[0.4, 0.14, 0.02]} radius={0.008} material={m.light} position={[0, 0.15, 0.84]} rotation-x={-0.35} />

      {/* figure */}
      <group ref={body} position-z={-0.12}>
        <mesh material={m.white} position-y={0.4} scale={[1, 1, 0.66]} castShadow receiveShadow>
          <capsuleGeometry args={[0.165, 0.22, 12, 32]} />
        </mesh>
        <mesh material={m.olive} position-y={0.12} scale={[1, 1, 0.72]} castShadow receiveShadow>
          <capsuleGeometry args={[0.135, 0.06, 12, 32]} />
        </mesh>
        <Rod r={0.05} h={0.12} material={m.gold} position-y={0.66} />
        <mesh material={m.white} position-y={0.83} scale={[0.86, 1.08, 0.95]} castShadow receiveShadow>
          <sphereGeometry args={[0.13, 40, 28]} />
        </mesh>
        <Ring r={0.114} tube={0.016} material={m.gold} position-y={0.875} rotation-x={Math.PI / 2 - 0.12} scale={[1, 1.08, 1.5]} />
        {/* the sensor */}
        <Ring r={0.142} tube={0.016} material={m.deep} position-y={0.17} rotation-x={Math.PI / 2} scale={[1, 0.74, 1]} />
        <Box size={[0.1, 0.08, 0.04]} radius={0.016} material={m.gold} position={[0, 0.17, 0.115]} />
        <mesh ref={sensor} material={m.light} position={[0, 0.17, 0.138]}><sphereGeometry args={[0.018, 16, 12]} /></mesh>

        {(["L", "R"] as const).map((side) => {
          const x = side === "L" ? 1 : -1;
          return (
            <group key={side}>
              <group position={[x * 0.215, 0.52, 0]}><Limb upper={0.29} lower={0.27} r={0.048} m={m} bind={bind(`arm${side}`)} /></group>
              <group position={[x * 0.085, 0.04, 0]}><Limb upper={0.42} lower={0.42} r={0.066} m={m} foot bind={bind(`leg${side}`)} /></group>
            </group>
          );
        })}
      </group>

      {/* the signal */}
      <group position={[-0.75, 0.5, -0.1]} rotation-y={-Math.PI / 2}>
        <mesh geometry={ribbon} castShadow>
          <meshPhysicalMaterial color="#4f5a24" side={THREE.DoubleSide} roughness={0.35} clearcoat={0.6} />
        </mesh>
      </group>
    </ModelFrame>
  );
}
