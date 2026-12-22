"use client";

import { useRef } from "react";
import * as THREE from "three";
import { play } from "@/lib/play";
import { Bottle, Box, Capsule, damp, makeTexture, ModelFrame, Nut, Ring, Rod, Screw, useMaterials, useModelFrame, useOwned } from "./kit";

const ITEMS = 6;
const SLATS = 44;
const LENGTH = 2.5;

/**
 * LIAD: products ride a belt through one scanner. Each new product gets its own
 * memory cartridge; the ones already there are never touched.
 */
export function ProductionLine() {
  const m = useMaterials();
  const riders = useRef<THREE.Group>(null!);
  const slats = useRef<THREE.InstancedMesh>(null!);
  const rollers = useRef<THREE.Group>(null!);
  const cartridges = useRef<THREE.Group>(null!);
  const lamp = useRef<THREE.Group>(null!);
  const curtain = useRef<THREE.Mesh>(null!);
  const kinds = useRef<number[]>([0, 0, 0, 0, 0, 0]);
  const travel = useRef(0);
  const work = useRef(new THREE.Object3D());

  const belt = useOwned(() => {
    const half = LENGTH / 2, r = 0.1;
    const s = new THREE.Shape();
    s.moveTo(-half, -r).lineTo(half, -r).absarc(half, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-half, r).absarc(-half, 0, r, Math.PI / 2, Math.PI * 1.5, false);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false, curveSegments: 24 });
    g.translate(0, 0, -0.3);
    return g;
  });
  const arch = useOwned(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.5, 0).lineTo(-0.5, 0.62).absarc(-0.28, 0.62, 0.22, Math.PI, Math.PI / 2, true);
    s.lineTo(0.28, 0.84).absarc(0.28, 0.62, 0.22, Math.PI / 2, 0, true).lineTo(0.5, 0).lineTo(0.37, 0);
    s.lineTo(0.37, 0.6).absarc(0.25, 0.6, 0.12, 0, Math.PI / 2, false).lineTo(-0.25, 0.72);
    s.absarc(-0.25, 0.6, 0.12, Math.PI / 2, Math.PI, false).lineTo(-0.37, 0).closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 4 });
    g.translate(0, 0, -0.17);
    return g;
  });
  const screen = useOwned(() => makeTexture(320, 640, (g) => {
    g.fillStyle = "#fbfaf2";
    g.fillRect(0, 0, 320, 640);
    g.fillStyle = "#4f5a24";
    g.fillRect(0, 0, 320, 104);
    g.fillStyle = "#fff";
    g.font = "800 44px 'Archivo Variable', Arial, sans-serif";
    g.fillText("LIAD", 26, 72);
    g.fillStyle = "#e9e7d4";
    g.beginPath(); g.roundRect(24, 130, 272, 236, 20); g.fill();
    g.strokeStyle = "#7c8a35"; g.lineWidth = 34;
    g.beginPath(); g.arc(160, 248, 66, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#e2790a";
    g.beginPath(); g.arc(206, 204, 20, 0, Math.PI * 2); g.fill();
    ["#d9a520", "#cfd0bd", "#cfd0bd"].forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath(); g.roundRect(24, 392 + i * 74, 272, 56, 14); g.fill();
    });
  }));

  useModelFrame("liad", (dt, t) => {
    const speed = 0.42;
    travel.current += dt * speed;
    const learned = play.liad;

    // Belt slats run over the top, round the end and back underneath.
    const o = work.current;
    const half = LENGTH / 2, r = 0.108, loop = LENGTH * 2 + Math.PI * 2 * r;
    for (let i = 0; i < SLATS; i++) {
      let d = (travel.current + (i / SLATS) * loop) % loop;
      if (d < LENGTH) o.position.set(-half + d, r, 0), (o.rotation.z = 0);
      else if ((d -= LENGTH) < Math.PI * r) {
        const a = Math.PI / 2 - d / r;
        o.position.set(half + Math.cos(a) * r, Math.sin(a) * r, 0);
        o.rotation.z = a - Math.PI / 2;
      } else if ((d -= Math.PI * r) < LENGTH) o.position.set(half - d, -r, 0), (o.rotation.z = Math.PI);
      else {
        const a = -Math.PI / 2 - (d - LENGTH) / r;
        o.position.set(-half + Math.cos(a) * r, Math.sin(a) * r, 0);
        o.rotation.z = a - Math.PI / 2;
      }
      o.updateMatrix();
      slats.current.setMatrixAt(i, o.matrix);
    }
    slats.current.instanceMatrix.needsUpdate = true;
    rollers.current.children.forEach((c) => (c.rotation.z = -travel.current / 0.05));

    let scanning = false;
    riders.current.children.forEach((g, i) => {
      const raw = travel.current / LENGTH + i / ITEMS;
      const u = raw % 1;
      const pass = Math.floor(raw);
      g.position.x = -half + u * LENGTH;
      // Only swap the product while it is off the end of the belt.
      if (g.userData.pass !== pass) {
        g.userData.pass = pass;
        kinds.current[i] = (pass * ITEMS + (ITEMS - i)) % learned;
        g.children.forEach((c, k) => (c.visible = k === kinds.current[i]));
      }
      g.scale.setScalar(THREE.MathUtils.smoothstep(u, 0, 0.06) * (1 - THREE.MathUtils.smoothstep(u, 0.94, 1)) + 0.001);
      if (Math.abs(g.position.x) < 0.17) scanning = true;
    });
    curtain.current.visible = scanning;

    cartridges.current.children.forEach((g, i) => {
      const slotIn = i < learned;
      g.position.z = damp(g.position.z, slotIn ? 0 : 0.5, 5, dt);
      g.scale.setScalar(damp(g.scale.x, slotIn ? 1 : 0.001, 6, dt));
    });
    lamp.current.children[scanning ? 2 : 1].scale.setScalar(1 + Math.sin(t * 9) * 0.03);
  });

  return (
    <ModelFrame id="liad" box={[1.5, 1.1]} pose={[0.36, 0.42]}>
      <group position={[0, -0.28, 0]}>
        {/* conveyor */}
        <mesh geometry={belt} material={m.rubber} castShadow receiveShadow />
        <instancedMesh ref={slats} args={[undefined, undefined, SLATS]} material={m.deep} castShadow receiveShadow frustumCulled={false}>
          <boxGeometry args={[0.1, 0.018, 0.58]} />
        </instancedMesh>
        {[-0.34, 0.34].map((z) => (
          <Box key={z} size={[LENGTH + 0.06, 0.13, 0.05]} radius={0.02} material={m.white} position={[0, 0, z]} />
        ))}
        <group ref={rollers}>
          {[-1.25, 1.25].map((x) => (
            <group key={x} position={[x, 0, 0]}>
              <Rod r={0.075} h={0.78} material={m.steel} rotation-x={Math.PI / 2} />
              <Box size={[0.1, 0.02, 0.8]} radius={0.005} material={m.brass} />
            </group>
          ))}
        </group>
        {[-1.02, 0, 1.02].flatMap((x) => [-0.3, 0.3].map((z) => (
          <group key={`${x}${z}`} position={[x, 0, z]}>
            <Rod r={0.032} h={0.46} material={m.steel} position-y={-0.29} />
            <Rod r={0.07} h={0.03} material={m.deep} position-y={-0.53} />
          </group>
        )))}

        {/* products */}
        <group ref={riders} position-y={0.12}>
          {Array.from({ length: ITEMS }, (_, i) => (
            <group key={i}>
              <group><Bottle material={m.white} cap={m.olive} scale={0.42} /></group>
              <group visible={false}><Nut material={m.steel} scale={0.36} position-y={0.06} /></group>
              <group visible={false}><Capsule a={m.white} b={m.olive} scale={0.42} position-y={0.08} rotation-y={0.6} /></group>
              <group visible={false}><Screw material={m.steel} scale={0.42} /></group>
            </group>
          ))}
        </group>

        {/* scanner */}
        <group rotation-y={Math.PI / 2}>
          <mesh geometry={arch} material={m.olive} castShadow receiveShadow />
          <Box size={[0.5, 0.05, 0.2]} radius={0.02} material={m.light} position-y={0.69} castShadow={false} />
          <mesh ref={curtain} material={m.beam} position-y={0.4}><planeGeometry args={[0.7, 0.58]} /></mesh>
        </group>
        <Ring r={0.07} tube={0.014} material={m.gold} position={[0.19, 0.62, 0.44]} rotation-y={Math.PI / 2} />
        <group ref={lamp} position={[0, 0.88, 0]}>
          <Rod r={0.02} h={0.12} material={m.steel} />
          <Rod r={0.05} h={0.07} material={m.olive} position-y={0.09} />
          <Rod r={0.05} h={0.07} material={m.light} position-y={0.17} />
          <Rod r={0.05} h={0.02} material={m.deep} position-y={0.22} />
        </group>

        {/* memory rack */}
        <group position={[-0.72, 0.58, -0.62]}>
          <Box size={[1.02, 0.72, 0.05]} material={m.olive} position-z={-0.16} />
          {[-0.24, 0, 0.24].map((x) => <Box key={x} size={[0.02, 0.7, 0.26]} radius={0.008} material={m.white} position={[x, 0, -0.02]} />)}
          <Box size={[1.06, 0.05, 0.36]} radius={0.02} material={m.white} position-y={-0.37} />
          <Box size={[1.06, 0.05, 0.36]} radius={0.02} material={m.white} position-y={0.37} />
          {[-0.53, 0.53].map((x) => <Box key={x} size={[0.05, 0.78, 0.36]} radius={0.02} material={m.white} position-x={x} />)}
          {[-0.45, 0.45].map((x) => <Rod key={x} r={0.03} h={0.75} material={m.steel} position={[x, -0.75, -0.05]} />)}
          <group ref={cartridges}>
            {[0, 1, 2, 3].map((i) => (
              <group key={i} position={[-0.36 + i * 0.24, 0, 0]} scale={i ? 0.001 : 1}>
                <Box size={[0.19, 0.62, 0.28]} material={i % 2 ? m.white : m.gold} />
                {[0.2, 0.12, 0.04].map((y) => (
                  <Box key={y} size={[0.12, 0.025, 0.01]} radius={0.004} material={m.deep} position={[0, y, 0.143]} />
                ))}
                <Rod r={0.026} h={0.012} material={m.light} position={[0, -0.2, 0.144]} rotation-x={Math.PI / 2} />
              </group>
            ))}
          </group>
        </group>

        {/* the phone client */}
        <group position={[0.98, 0.02, 0.62]} rotation={[-0.2, -0.3, 0]}>
          <Box size={[0.34, 0.66, 0.04]} radius={0.02} material={m.deep} />
          <mesh position-z={0.0215}>
            <planeGeometry args={[0.3, 0.6]} />
            <meshBasicMaterial map={screen} />
          </mesh>
          <Box size={[0.26, 0.05, 0.22]} radius={0.02} material={m.gold} position={[0, -0.34, -0.04]} />
          <Rod r={0.025} h={0.3} material={m.steel} position={[0, -0.47, -0.08]} />
        </group>
      </group>
    </ModelFrame>
  );
}
