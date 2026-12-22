"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { stage } from "@/lib/stage";
import { VelocityLensEffect } from "./shaders/VelocityLensEffect";

export function Effects() {
  const lens = useMemo(() => new VelocityLensEffect(), []);
  useEffect(() => () => lens.dispose(), [lens]);
  useFrame(({ clock }) => {
    lens.set(stage.velocity, stage.reducedMotion ? 0 : clock.elapsedTime % 10);
  });
  return (
    <EffectComposer multisampling={4}>
      <primitive object={lens} dispose={null} />
    </EffectComposer>
  );
}
