"use client";

import { useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { stage } from "@/lib/stage";

type Pose = {
  camera: [number, number, number];
  /** Sculpture offset as a share of the visible width and height, so it reflows. */
  wide: [number, number];
  tall: [number, number];
  turn: [number, number, number];
  size: number;
};

/** One pose per formation. Tune the choreography here. */
const poses: Pose[] = [
  { camera: [0, 0.3, 9],      wide: [0.255, 0],   tall: [0, 0.2],   turn: [-0.5, 0.45, 0.1],  size: 0.93 },
  { camera: [-1.6, -1.2, 8],  wide: [0.2, 0],     tall: [0, 0.16],  turn: [-0.45, -0.3, 0.08], size: 0.8 },
  { camera: [2.2, 4.6, 8],    wide: [0.2, -0.02], tall: [0, 0.24],  turn: [0.22, 0.5, 0],      size: 0.94 },
  { camera: [-0.6, 0.8, 8.5], wide: [0.22, 0],    tall: [0, 0.2],   turn: [-0.35, -0.5, 0],   size: 1 },
];

const { damp, lerp } = THREE.MathUtils;

/** Moves the camera between poses and gives the sculpture its weight under the pointer. */
export function Rig({ children }: { children: ReactNode }) {
  const group = useRef<THREE.Group>(null!);
  const camera = useThree((s) => s.camera);
  const eased = useRef(stage.formation);
  const tilt = useRef({ x: 0, y: 0 });
  const shown = useRef(1);

  useFrame(({ pointer, size, clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 1 / 20);
    const f = (eased.current = damp(eased.current, stage.formation, 4, dt));
    const i = Math.min(poses.length - 2, Math.max(0, Math.floor(f)));
    const raw = Math.min(1, Math.max(0, f - i));
    const k = raw * raw * (3 - 2 * raw);
    const a = poses[i], b = poses[i + 1];

    camera.position.set(
      lerp(a.camera[0], b.camera[0], k),
      lerp(a.camera[1], b.camera[1], k),
      lerp(a.camera[2], b.camera[2], k),
    );
    camera.lookAt(0, 0, 0);

    // Heavy, damped lean toward the pointer.
    const live = stage.reducedMotion ? 0 : 1;
    tilt.current.x = damp(tilt.current.x, -pointer.y * 0.2 * live, 2.6, dt);
    tilt.current.y = damp(tilt.current.y, pointer.x * 0.32 * live, 2.6, dt);

    const aspect = size.width / size.height;
    // Matches the page: below 1024px the text stacks under the sculpture.
    const tall = aspect < 0.95 || (size.width < 1024 && aspect < 1.5);
    const height = 2 * camera.position.length() * Math.tan((17.5 * Math.PI) / 180);
    const width = height * aspect;
    const from = tall ? a.tall : a.wide;
    const to = tall ? b.tall : b.wide;

    // Offset along the camera's own axes, so "right" stays right as it orbits.
    const g = group.current;
    // Steps out to the right while the project models have the floor.
    shown.current = damp(shown.current, stage.tiles ? 1 : 0, 3.2, dt);
    const away = (1 - shown.current) * width * 1.15;
    g.position.set(lerp(from[0], to[0], k) * width + away, lerp(from[1], to[1], k) * height, 0);
    g.visible = shown.current > 0.02;
    g.position.applyQuaternion(camera.quaternion);
    g.rotation.set(
      lerp(a.turn[0], b.turn[0], k) + tilt.current.x + stage.velocity * 0.22,
      lerp(a.turn[1], b.turn[1], k) + tilt.current.y + Math.sin(clock.elapsedTime * 0.16) * 0.16 * live,
      lerp(a.turn[2], b.turn[2], k),
    );
    // Fit: never wider than its share of the screen.
    const fit = tall
      ? Math.min((width * 0.86) / 6, (height * 0.42) / 6)
      : Math.min(1, (width * 0.52) / 6);
    g.scale.setScalar(lerp(a.size, b.size, k) * fit);
  });

  return <group ref={group}>{children}</group>;
}
