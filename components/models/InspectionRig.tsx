"use client";

import { useRef } from "react";
import * as THREE from "three";
import { play } from "@/lib/play";
import { Ball, Box, damp, ModelFrame, Nut, Pipe, Ring, Rod, useMaterials, useModelFrame, useOwned } from "./kit";

const TICKS = Array.from({ length: 48 }, (_, i) => (i / 48) * Math.PI * 2);

/**
 * ProtoTrust: a part on an inspection stand. The camera compares it with three
 * learned prototypes, and the dial says how far to trust the verdict.
 */
export function InspectionRig() {
  const m = useMaterials();
  const table = useRef<THREE.Group>(null!);
  const scratch = useRef<THREE.Mesh>(null!);
  const halo = useRef<THREE.Mesh>(null!);
  const sheet = useRef<THREE.Mesh>(null!);
  const needle = useRef<THREE.Group>(null!);
  const fog = useRef<THREE.Mesh>(null!);
  const prototypes = useRef<THREE.Group>(null!);
  const haze = useOwned(() => new THREE.MeshPhysicalMaterial({
    color: "#f4f3e6", transparent: true, opacity: 0, roughness: 1, depthWrite: false,
  }));
  const scratchShape = useOwned(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.09, 0, 0.44), new THREE.Vector3(0.02, 0.006, 0.34),
    new THREE.Vector3(0.1, 0, 0.36), new THREE.Vector3(0.24, 0.004, 0.24), new THREE.Vector3(0.35, 0, 0.23),
  ]), 40, 0.013, 8));

  useModelFrame("prototrust", (dt, t) => {
    const state = play.prototrust;
    const flawed = state === "scratched" ? 1 : 0;
    table.current.rotation.y += dt * 0.35;
    const s = damp(scratch.current.scale.x, flawed, 6, dt);
    scratch.current.scale.setScalar(Math.max(0.001, s));
    halo.current.scale.setScalar(Math.max(0.001, s * (1 + Math.sin(t * 4) * 0.08)));
    sheet.current.position.x = Math.sin(t * 1.3) * 0.48;
    haze.opacity = damp(haze.opacity, state === "blurred" ? 0.72 : 0, 4, dt);
    fog.current.visible = haze.opacity > 0.01;
    // Left is low trust, right is high.
    needle.current.rotation.z = damp(
      needle.current.rotation.z,
      (state === "blurred" ? 0.95 : -0.85) + Math.sin(t * 7) * 0.02, 4, dt,
    );
    prototypes.current.children.forEach((c, i) => {
      c.position.y = 0.42 + Math.sin(t * 1.1 + i * 1.7) * 0.03 - i * 0.36;
      c.children[0].rotation.y = t * 0.5 + i;
    });
  });

  return (
    <ModelFrame id="prototrust" box={[1.36, 1.34]} pose={[0.36, -0.42]}>
      <group position={[-0.12, 0.1, 0]}>
        {/* stand */}
        <Rod r={0.98} h={0.12} material={m.olive} position-y={-0.86} sides={96} />
        <Ring r={0.98} tube={0.03} material={m.gold} position-y={-0.8} rotation-x={Math.PI / 2} />
        <group ref={table}>
          <Rod r={0.78} h={0.1} material={m.white} position-y={-0.73} sides={96} />
          {TICKS.map((a, i) => (
            <mesh key={a} material={i % 4 ? m.deep : m.gold}
              position={[Math.cos(a) * 0.71, -0.677, Math.sin(a) * 0.71]} rotation-y={-a}>
              <boxGeometry args={[i % 4 ? 0.05 : 0.09, 0.006, 0.01]} />
            </mesh>
          ))}
          <Nut material={m.gold} position-y={-0.51} scale={1.06} />
          <group position-y={-0.333}>
            <mesh ref={scratch} geometry={scratchShape} material={m.ember} />
            <mesh ref={halo} material={m.ember} position={[0.13, 0.012, 0.33]} rotation-x={-Math.PI / 2}>
              <torusGeometry args={[0.2, 0.008, 8, 48]} />
            </mesh>
          </group>
        </group>
        <mesh ref={sheet} material={m.beam} position-y={-0.25} rotation-y={Math.PI / 2}>
          <planeGeometry args={[1.2, 0.72]} />
        </mesh>

        {/* arm, ring light and camera */}
        <Pipe material={m.deep} r={0.045}
          points={[[-0.82, -0.8, -0.42], [-0.86, -0.1, -0.46], [-0.8, 0.62, -0.42], [-0.42, 0.92, -0.2], [0, 0.94, 0]]} />
        <Ball r={0.075} material={m.gold} position={[-0.86, -0.1, -0.46]} />
        <Ring r={0.4} tube={0.058} material={m.white} position-y={0.24} rotation-x={Math.PI / 2} />
        <Ring r={0.4} tube={0.03} material={m.light} position-y={0.2} rotation-x={Math.PI / 2} />
        {[0, 2.1, 4.2].map((a) => (
          <Rod key={a} r={0.012} h={0.4} material={m.steel} position={[Math.cos(a) * 0.3, 0.42, Math.sin(a) * 0.3]}
            rotation={[-Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42]} />
        ))}
        <Box size={[0.4, 0.34, 0.34]} radius={0.05} material={m.white} position-y={0.8} />
        <Box size={[0.42, 0.05, 0.36]} radius={0.02} material={m.gold} position-y={0.86} />
        <Rod r={0.13} h={0.18} material={m.deep} position-y={0.56} />
        <Ring r={0.13} tube={0.018} material={m.gold} position-y={0.48} rotation-x={Math.PI / 2} />
        <Ball r={0.105} material={m.glass} position-y={0.47} scale-y={0.45} />

        {/* smeared view */}
        <mesh ref={fog} material={haze} position-y={-0.3}><sphereGeometry args={[0.7, 40, 24]} /></mesh>

        {/* trust dial */}
        <group position={[0.02, -0.8, 1.02]} rotation-x={-0.28}>
          <mesh material={m.white} rotation-x={Math.PI / 2} castShadow receiveShadow>
            <cylinderGeometry args={[0.27, 0.29, 0.07, 64]} />
          </mesh>
          <Ring r={0.27} tube={0.022} material={m.gold} position-z={0.035} />
          <Ring r={0.19} tube={0.018} arc={1.1} material={m.ember} position-z={0.04} rotation-z={2.2} />
          <Ring r={0.19} tube={0.018} arc={2.1} material={m.olive} position-z={0.04} rotation-z={-0.1} />
          <group ref={needle} position-z={0.052}>
            <Rod r={0.016} top={0.004} h={0.2} material={m.deep} position-y={0.09} />
          </group>
          <Ball r={0.03} material={m.gold} position-z={0.055} />
        </group>

        {/* the prototypes it compares against */}
        <group ref={prototypes} position={[1.14, 0, -0.1]}>
          {[0, 1, 2].map((i) => (
            <group key={i}>
              <group><Nut material={i === 0 ? m.brass : m.steel} scale={0.27} rotation-x={0.9} /></group>
              <Ring r={0.2} tube={0.009} material={m.gold} />
            </group>
          ))}
        </group>
        {[0.42, 0.06, -0.3].map((y, i) => (
          <Pipe key={y} material={m.gold} r={0.007} points={[[0.42, -0.42, 0.05], [0.68, -0.2 + i * -0.08, 0.02], [0.95, y, -0.1]]} />
        ))}
      </group>
    </ModelFrame>
  );
}
