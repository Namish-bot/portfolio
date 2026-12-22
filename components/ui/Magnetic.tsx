"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { stage } from "@/lib/stage";

/** Pulls its child toward the pointer and springs back on leave. Mouse only. */
export function Magnetic({
  children, strength = 0.3, className = "inline-block",
}: {
  children: ReactNode; strength?: number; className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP((_, contextSafe) => {
    const el = ref.current!;
    const move = contextSafe!((e: PointerEvent) => {
      if (e.pointerType !== "mouse" || stage.reducedMotion) return;
      const r = el.getBoundingClientRect();
      // Subtract the current offset, or the target would chase itself.
      const x = e.clientX - (r.left + r.width / 2 - Number(gsap.getProperty(el, "x")));
      const y = e.clientY - (r.top + r.height / 2 - Number(gsap.getProperty(el, "y")));
      gsap.to(el, { x: x * strength, y: y * strength, duration: 0.5, ease: "power3.out", overwrite: true });
    });
    const leave = contextSafe!(() => {
      gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, 0.4)", overwrite: true });
    });
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, { dependencies: [strength] });

  return <div ref={ref} className={className}>{children}</div>;
}
