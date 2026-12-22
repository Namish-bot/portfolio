"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { stage } from "@/lib/stage";

/** Skews and offsets its children with scroll speed. `depth` sets how loosely they hang. */
export function VelocityBend({
  children, className, skew = 5, depth = 18,
}: {
  children: ReactNode; className?: string; skew?: number; depth?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const setSkew = gsap.quickSetter(ref.current, "skewY", "deg");
    const setY = gsap.quickSetter(ref.current, "y", "px");
    let last = 0;
    const tick = () => {
      if (stage.velocity === last) return; // no style writes while the page is still
      last = stage.velocity;
      setSkew(last * skew);
      setY(last * depth);
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, { dependencies: [skew, depth] });

  return <div ref={ref} className={className}>{children}</div>;
}
