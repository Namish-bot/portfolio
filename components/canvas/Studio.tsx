"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { stage } from "@/lib/stage";
import { themes } from "@/lib/themes";
import { plasterBody, plasterHead } from "./shaders/plaster";

/** Lights, reflections and backdrop. Everything is procedural: no HDR downloads. */
export function Studio({ shadows }: { shadows: boolean }) {
  const scene = useThree((s) => s.scene);
  const key = useRef<THREE.DirectionalLight>(null!);
  const probe = useRef<THREE.PointLight>(null!);
  const wall = useRef<THREE.Mesh>(null!);
  const plaster = useMemo(() => {
    const uniforms = {
      uGround: { value: new THREE.Color(themes.white.ground) },
      uScroll: { value: 0 },
    };
    const material = new THREE.ShadowMaterial({ transparent: false });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vWall;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWall = position.xy;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\n${plasterHead}`)
        .replace(/gl_FragColor = [^;]+;/, plasterBody);
    };
    return { material, uniforms };
  }, []);
  useEffect(() => () => plaster.material.dispose(), [plaster]);
  const color = useMemo(() => new THREE.Color(), []);
  const ground = useMemo(() => new THREE.Color(themes.white.ground), []);
  const ahead = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera, pointer, viewport }, rawDelta) => {
    const dt = Math.min(rawDelta, 1 / 20);
    const theme = themes[stage.theme];
    const k = 1 - Math.exp(-5 * dt);
    ground.lerp(color.set(theme.ground), k);
    scene.background = ground;
    plaster.uniforms.uGround.value.copy(ground);
    plaster.uniforms.uScroll.value = window.scrollY / window.innerHeight;
    key.current.color.lerp(color.set(theme.key), k);
    probe.current.color.lerp(color.set(theme.heatHigh), k);

    // A small warm lamp travels with the pointer, like an inspection torch.
    const side = stage.tiles ? -1 : stage.lightSide;
    key.current.position.x = THREE.MathUtils.damp(key.current.position.x, side * 4, 3, dt);

    const p = probe.current.position;
    p.x = THREE.MathUtils.damp(p.x, pointer.x * viewport.width * 0.5, 4, dt);
    p.y = THREE.MathUtils.damp(p.y, pointer.y * viewport.height * 0.5, 4, dt);

    // The wall that catches the shadow stays square to the lens.
    camera.getWorldDirection(ahead);
    wall.current.position.copy(ahead).multiplyScalar(3.6);
    wall.current.quaternion.copy(camera.quaternion);
  });

  return (
    <>
      <hemisphereLight args={["#ffffff", "#a9a88c", 1.25]} />
      <directionalLight
        ref={key}
        position={[-4, 4.6, 8]}
        intensity={2.7}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={7}
      >
        <orthographicCamera attach="shadow-camera" args={[-8, 8, 8, -8, 0.5, 24]} />
      </directionalLight>
      <pointLight ref={probe} position={[0, 0, 3.4]} intensity={5} distance={7} decay={2} />

      <mesh ref={wall} receiveShadow raycast={() => null}>
        <planeGeometry args={[60, 40]} />
        <primitive object={plaster.material} attach="material" dispose={null} />
      </mesh>

      {/* A bright studio, so the metal has something to reflect. */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#c4bfa4"]} />
        <Lightformer form="rect" intensity={3} position={[-4, 5, 3]} scale={[8, 2, 1]} />
        <Lightformer form="rect" intensity={2} position={[6, 1, 2]} scale={[1.2, 8, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[-6, 0, 1]} scale={[0.6, 7, 1]} />
        <Lightformer form="rect" intensity={1} position={[0, -5, 3]} scale={[8, 1.5, 1]} />
        <Lightformer form="rect" color="#2a2d18" intensity={1} position={[2, 0.5, 6]} scale={[1.5, 9, 1]} />
      </Environment>
    </>
  );
}
