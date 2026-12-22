"use client";

import { Suspense, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { TileField } from "./TileField";
import { Rig } from "./Rig";
import { Studio } from "./Studio";
import { Effects } from "./Effects";
import { Models } from "@/components/models/Models";

/** Quality steps, best first. PerformanceMonitor walks down when frames drop. */
const tiers = [
  { dpr: [1, 2] as [number, number], shadows: true, effects: true },
  { dpr: [1, 1.25] as [number, number], shadows: true, effects: true },
  { dpr: 1, shadows: true, effects: false },
  { dpr: 0.75, shadows: false, effects: false },
];

function hasWebGL2() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/**
 * Fixed, full-viewport canvas behind the page.
 * The wrapper ignores the pointer, so links and text selection keep working.
 * R3F listens on <html> instead (eventSource), so the tiles still get raycasts.
 */
export default function Scene() {
  const [source, setSource] = useState<HTMLElement | null>(null);
  const [tier, setTier] = useState(0);

  useEffect(() => {
    // Without WebGL2 the page stays a flat enamel ground and remains fully usable.
    if (hasWebGL2()) setSource(document.documentElement);
  }, []);

  if (!source) return null;
  const quality = tiers[tier];

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0">
      <Canvas
        dpr={quality.dpr}
        shadows="percentage"
        flat // no tone mapping: the ground must match the CSS colour exactly
        gl={{ antialias: false, powerPreference: "high-performance" }}
        camera={{ fov: 35, near: 0.1, far: 60, position: [0, 0.3, 9] }}
        eventSource={source}
        eventPrefix="client"
        style={{ pointerEvents: "none" }}
      >
        <PerformanceMonitor
          onDecline={() => setTier((t) => Math.min(tiers.length - 1, t + 1))}
        />
        <Suspense fallback={null}>
          <Studio shadows={quality.shadows} />
          <Rig>
            <TileField />
          </Rig>
          <Models />
          {quality.effects && <Effects />}
        </Suspense>
      </Canvas>
    </div>
  );
}
