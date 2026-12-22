"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { competitions } from "@/lib/content";
import { play } from "@/lib/play";
import { damp, makeTexture, ModelFrame, Ring, Rod, useMaterials, useModelFrame, useOwned } from "./kit";

const LENGTH = 1.02; // ribbon, from the rail to the medal's centre
const CONFETTI = 90;

function Medal({ index }: { index: number }) {
  const m = useMaterials();
  const c = competitions[index];
  const swing = useRef<THREE.Group>(null!);
  const disc = useRef<THREE.Group>(null!);
  const motion = useRef({ angle: 0, speed: 0, turn: 0, hits: 0, lastX: 0 });
  const metal = [m.gold, m.white, m.brass][index];

  const rim = useOwned(() => {
    const s = new THREE.Shape();
    for (let i = 0; i <= 240; i++) {
      const a = (i / 240) * Math.PI * 2;
      const r = 0.4 + Math.cos(a * [24, 12, 32][index]) * [0.012, 0.022, 0.009][index];
      if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.moveTo(r, 0);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.016, bevelThickness: 0.02, bevelSegments: 4 });
    g.translate(0, 0, -0.025);
    return g;
  });

  const face = (back: boolean) => makeTexture(512, 512, (g) => {
    g.fillStyle = ["#55621f", "#d5a01f", "#f3f2e6"][index];
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = ["#ffe9a8", "#2f3812", "#4f5a24"][index];
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (back) {
      g.font = "800 76px 'Archivo Variable', Arial, sans-serif";
      const words = c.event.split(" ").slice(0, 2);
      words.forEach((w, i) => g.fillText(w, 256, 206 + i * 82, 400));
      g.font = "700 58px 'Archivo Variable', Arial, sans-serif";
      g.fillText(c.year, 256, 376);
      return;
    }
    g.font = `900 ${c.result === "100" ? 176 : 190}px 'Archivo Variable', Arial, sans-serif`;
    g.fillText(c.result === "100" ? "100" : c.result, 256, 270, 400);
    if (c.result === "100") {
      g.font = "800 62px 'Archivo Variable', Arial, sans-serif";
      g.fillText("percent", 256, 384);
    }
  });
  const front = useOwned(() => face(false));
  const back = useOwned(() => face(true));

  useModelFrame("medals", (dt, t, slot) => {
    const s = motion.current;
    const chosen = play.medal === index;
    if (chosen && s.hits !== play.medalHits) {
      s.hits = play.medalHits;
      s.turn += Math.PI * 2;
      s.speed += 1.5;
    }
    // Pendulum. The pointer brushes past and pushes whichever medal it crosses.
    const x = (index - 1) * 0.62; // where this medal sits across the slot, -1..1
    const dx = slot.px - s.lastX;
    if (slot.over && Math.abs(slot.px - x) < 0.24 && slot.py < 0.45) s.speed += THREE.MathUtils.clamp(dx, -0.2, 0.2) * 9;
    s.lastX = slot.px;
    s.speed += (-9.5 * Math.sin(s.angle) - 0.9 * s.speed + Math.sin(t * 0.9 + index * 2) * 0.05) * dt;
    s.angle = THREE.MathUtils.clamp(s.angle + s.speed * dt, -0.9, 0.9);
    swing.current.rotation.z = s.angle;
    swing.current.position.z = damp(swing.current.position.z, chosen ? 0.42 : 0, 5, dt);
    disc.current.rotation.y = damp(disc.current.rotation.y, s.turn, 2.6, dt) + Math.sin(t * 0.7 + index) * 0.004;
    disc.current.scale.setScalar(damp(disc.current.scale.x, chosen ? 1.16 : 0.94, 6, dt));
  });

  return (
    <group position={[(index - 1) * 0.98, 0.86, 0]}>
      <group ref={swing}>
        {/* a folded ribbon: two strips meeting at the clasp */}
        {[-1, 1].map((k) => (
          <mesh key={k} material={k > 0 ? [m.olive, m.gold, m.deep][index] : [m.white, m.olive, m.white][index]}
            position={[k * 0.075, -0.29, k * 0.006]} rotation-z={k * -0.2} castShadow receiveShadow>
            <boxGeometry args={[0.17, 0.62, 0.012]} />
          </mesh>
        ))}
        <Ring r={0.06} tube={0.015} material={m.gold} position-y={-0.6} />
        <group ref={disc} position-y={-LENGTH}>
          <mesh geometry={rim} material={metal} castShadow receiveShadow />
          <Ring r={0.335} tube={0.016} material={index === 1 ? m.gold : m.white} position-z={0.05} />
          <Ring r={0.335} tube={0.016} material={index === 1 ? m.gold : m.white} position-z={-0.05} />
          <mesh position-z={0.052}><circleGeometry args={[0.33, 64]} />
            <meshPhysicalMaterial map={front} bumpMap={front} bumpScale={2} roughness={0.4} clearcoat={0.7} envMapIntensity={0.6} /></mesh>
          <mesh position-z={-0.052} rotation-y={Math.PI}><circleGeometry args={[0.33, 64]} />
            <meshPhysicalMaterial map={back} roughness={0.4} clearcoat={0.7} envMapIntensity={0.6} /></mesh>
        </group>
      </group>
    </group>
  );
}

/** Falls once each time a medal is chosen. */
function Confetti() {
  const m = useMaterials();
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const seen = useRef(0);
  const o = useMemo(() => new THREE.Object3D(), []);
  const bits = useMemo(() => Array.from({ length: CONFETTI }, () => ({
    p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), r: Math.random() * 6, w: Math.random() * 8 - 4, life: 0,
  })), []);

  useModelFrame("medals", (dt) => {
    if (seen.current !== play.medalHits) {
      seen.current = play.medalHits;
      bits.forEach((b) => {
        const a = Math.random() * Math.PI * 2, s = 0.6 + Math.random() * 1.5;
        b.p.set((play.medal - 1) * 0.98, -0.15, 0.4);
        b.v.set(Math.cos(a) * s, 0.8 + Math.random() * 1.7, Math.sin(a) * s * 0.6 + 0.3);
        b.life = 1;
      });
    }
    bits.forEach((b, i) => {
      b.life = Math.max(0, b.life - dt * 0.42);
      b.v.y -= 3 * dt;
      b.v.multiplyScalar(Math.exp(-1.3 * dt));
      b.p.addScaledVector(b.v, dt);
      b.r += b.w * dt;
      o.position.copy(b.p);
      o.rotation.set(b.r, b.r * 0.7, b.r * 1.3);
      o.scale.setScalar(Math.min(1, b.life * 4) + 0.0001);
      o.updateMatrix();
      mesh.current.setMatrixAt(i, o.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.visible = bits[0].life > 0;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, CONFETTI]} material={m.gold} frustumCulled={false}>
      <boxGeometry args={[0.045, 0.028, 0.004]} />
    </instancedMesh>
  );
}

/** Three medals on a rail. Brush past to swing them, choose one to bring it forward. */
export function Medals() {
  const m = useMaterials();
  return (
    <ModelFrame id="medals" box={[1.6, 0.86]} pose={[0.06, -0.12]} turnWithScroll={0.4}>
      <group position-y={-0.14}>
      <Rod r={0.035} h={3} material={m.gold} position-y={0.88} rotation-z={Math.PI / 2} />
      {[-1.5, 1.5].map((x) => <mesh key={x} material={m.white} position={[x, 0.88, 0]} castShadow><sphereGeometry args={[0.07, 32, 20]} /></mesh>)}
      {[0, 1, 2].map((i) => <Medal key={i} index={i} />)}
      <Confetti />
      </group>
    </ModelFrame>
  );
}

