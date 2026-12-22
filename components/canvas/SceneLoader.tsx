"use client";

import dynamic from "next/dynamic";

/** three.js stays out of the first bundle, so text paints before the 3D arrives. */
export const SceneLoader = dynamic(() => import("./Scene"), { ssr: false });
