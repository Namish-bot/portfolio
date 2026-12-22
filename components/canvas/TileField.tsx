"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { stage } from "@/lib/stage";
import { themes } from "@/lib/themes";
import { buildFormations, tilePosition, TILE_COUNT, TILE_DEPTH } from "@/lib/formations";
import {
  tileFragmentColor, tileFragmentHead, tileFragmentLight,
  tileFragmentNormal, tileFragmentRoughness,
  tileVertexBody, tileVertexHead,
} from "./shaders/tiles";

const damp = THREE.MathUtils.damp;

/** Everything here is created once and disposed by hand on unmount. */
function createField() {
  const forms = buildFormations();
  const base = themes.white;
  const uniforms = {
    uForms: { value: forms.texture },
    uFormation: { value: 0 },
    uTime: { value: 0 },
    uVelocity: { value: 0 },
    uCalm: { value: 1 },
    uHit: { value: new THREE.Vector3() },
    uHitStrength: { value: 0 },
    uPulse: { value: new THREE.Vector3() },
    uPulseAge: { value: 99 },
    uTile: { value: new THREE.Color(base.tile) },
    uFleck: { value: new THREE.Color(base.fleck) },
    uHeatLow: { value: new THREE.Color(base.heatLow) },
    uHeatHigh: { value: new THREE.Color(base.heatHigh) },
    uRim: { value: new THREE.Color(base.ground) },
  };

  const geometry = new RoundedBoxGeometry(1, 1, TILE_DEPTH, 1, 0.06);

  const material = new THREE.MeshPhysicalMaterial({
    roughness: 0.42,
    metalness: 0,
    clearcoat: 0.55,
    clearcoatRoughness: 0.28,
    envMapIntensity: 0.9,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${tileVertexHead}`)
      .replace(
        "#include <beginnormal_vertex>",
        `${tileVertexBody}\n vec3 objectNormal = qRotate(tQuat, normal);`,
      )
      .replace(
        "#include <begin_vertex>",
        "vec3 transformed = qRotate(tQuat, position * tScale) + tPos;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${tileFragmentHead}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${tileFragmentColor}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${tileFragmentRoughness}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${tileFragmentNormal}`)
      .replace("#include <opaque_fragment>", `${tileFragmentLight}\n#include <opaque_fragment>`);
  };

  // The shadow pass needs the same displacement or shadows would not follow the tiles.
  // Tiles are cast slightly oversize: that closes the hairline gaps, which would
  // otherwise alias into moire on the wall.
  const depth = new THREE.MeshDepthMaterial();
  depth.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${tileVertexHead}`)
      .replace(
        "#include <begin_vertex>",
        `${tileVertexBody}\n vec3 transformed = qRotate(tQuat, position * vec3(1.12, 1.12, 1.0) * tScale) + tPos;`,
      );
  };

  const mesh = new THREE.InstancedMesh(geometry, material, TILE_COUNT);
  const identity = new THREE.Matrix4();
  for (let i = 0; i < TILE_COUNT; i++) mesh.setMatrixAt(i, identity);
  mesh.customDepthMaterial = depth;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false; // the GPU moves tiles outside the CPU-side bounds

  // Tiles are placed in the shader, so three's own raycast can't see them.
  // This one tests the ray against the CPU mirror of the morph.
  const inverse = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const p = new THREE.Vector3();
  const best = new THREE.Vector3();
  mesh.raycast = (raycaster, hits) => {
    if (!mesh.parent?.visible) return;
    inverse.copy(mesh.matrixWorld).invert();
    ray.copy(raycaster.ray).applyMatrix4(inverse);
    let nearest = Infinity;
    let id = -1;
    for (let i = 0; i < TILE_COUNT; i++) {
      tilePosition(forms, i, uniforms.uFormation.value, p);
      if (ray.distanceSqToPoint(p) > 0.028) continue;
      const along = p.distanceToSquared(ray.origin);
      if (along < nearest) {
        nearest = along;
        id = i;
        best.copy(p);
      }
    }
    if (id < 0) return;
    const point = best.clone().applyMatrix4(mesh.matrixWorld);
    hits.push({
      distance: raycaster.ray.origin.distanceTo(point),
      point, object: mesh, instanceId: id,
    });
  };

  const dispose = () => {
    geometry.dispose();
    material.dispose();
    depth.dispose();
    forms.texture.dispose();
    mesh.dispose();
  };
  return { mesh, uniforms, forms, dispose };
}

export function TileField() {
  const field = useMemo(createField, []);
  const target = useRef(new THREE.Vector3());
  const speed = useRef(new THREE.Vector3());
  const color = useMemo(() => new THREE.Color(), []);
  const lastSeen = useRef(-10);

  useEffect(() => () => {
    field.dispose();
    stage.overTile = false;
  }, [field]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 1 / 20); // a dropped frame must not explode the spring
    const { uniforms: u, forms, mesh } = field;
    if (!mesh.parent?.visible) {
      stage.overTile = false;
      return;
    }
    const t = state.clock.elapsedTime;

    u.uTime.value = t;
    u.uCalm.value = stage.reducedMotion ? 0 : 1;
    u.uFormation.value = damp(u.uFormation.value, stage.formation, 5, dt);
    u.uVelocity.value = stage.velocity;
    u.uPulseAge.value += dt;

    // Scrolling moves the sculpture under a still pointer, so look again.
    if (Math.abs(stage.velocity) > 0.02) state.events.update?.();

    // With no pointer on it (or on touch), the inspection spot patrols by itself.
    if (stage.overTile) lastSeen.current = t;
    const patrolling = !stage.overTile && t - lastSeen.current > 2.5 && !stage.reducedMotion;
    if (patrolling) {
      const i = (Math.floor(t / 2.6) * 389) % TILE_COUNT;
      tilePosition(forms, i, u.uFormation.value, target.current);
    }

    // Under-damped spring: the raised spot has mass, overshoots a little, then settles.
    const hit = u.uHit.value;
    const stiffness = patrolling ? 5 : 130;
    const friction = patrolling ? 4 : 15;
    const v = speed.current;
    v.x += ((target.current.x - hit.x) * stiffness - v.x * friction) * dt;
    v.y += ((target.current.y - hit.y) * stiffness - v.y * friction) * dt;
    v.z += ((target.current.z - hit.z) * stiffness - v.z * friction) * dt;
    hit.addScaledVector(v, dt);
    u.uHitStrength.value = damp(
      u.uHitStrength.value, stage.overTile ? 1 : patrolling ? 0.55 : 0, 6, dt,
    );

    const theme = themes[stage.theme];
    const k = 1 - Math.exp(-5 * dt);
    u.uTile.value.lerp(color.set(theme.tile), k);
    u.uFleck.value.lerp(color.set(theme.fleck), k);
    u.uHeatLow.value.lerp(color.set(theme.heatLow), k);
    u.uHeatHigh.value.lerp(color.set(theme.heatHigh), k);
    u.uRim.value.lerp(color.set(theme.ground), k);
  });

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType === "touch") return;
    stage.overTile = true;
    field.mesh.worldToLocal(target.current.copy(e.point));
  };
  const onLeave = () => {
    stage.overTile = false;
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    // A click meant for a link or button should not also strike the sculpture.
    if ((e.nativeEvent.target as Element | null)?.closest?.("a,button,input")) return;
    field.uniforms.uPulse.value.copy(field.mesh.worldToLocal(e.point.clone()));
    field.uniforms.uPulseAge.value = 0;
  };

  return (
    <primitive
      object={field.mesh}
      dispose={null}
      onPointerMove={onMove}
      onPointerOut={onLeave}
      onClick={onClick}
    />
  );
}
