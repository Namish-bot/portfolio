"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { stage } from "@/lib/stage";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const LenisContext = createContext<Lenis | null>(null);

/** The live Lenis instance, or null before mount and under reduced motion. */
export const useLenis = () => useContext(LenisContext);

/**
 * Inertial scrolling, plus the one velocity signal everything else reads.
 *
 * Lenis reports velocity in px per frame, which changes with screen height and
 * refresh rate. Here it is measured in viewport heights per second, squashed by
 * tanh and damped, so a flick feels the same on a 60 Hz laptop and a 144 Hz 4K panel.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    stage.reducedMotion = reduced;

    const instance = reduced
      ? null
      : new Lenis({
          lerp: 0.09,
          wheelMultiplier: 1,
          syncTouch: false, // phones already have good native inertia
          anchors: true,
          autoRaf: false,
        });
    instance?.on("scroll", ScrollTrigger.update);
    setLenis(instance);

    let last = window.scrollY;
    const tick = (time: number, deltaMs: number) => {
      instance?.raf(time * 1000);
      const dt = Math.min(Math.max(deltaMs, 1), 50) / 1000;
      const y = instance ? instance.animatedScroll : window.scrollY;
      const screensPerSecond = (y - last) / window.innerHeight / dt;
      last = y;
      const target = reduced ? 0 : Math.tanh(screensPerSecond / 3.5);
      // Quick to respond, slower to let go: that release is what reads as elastic.
      const rate = Math.abs(target) > Math.abs(stage.velocity) ? 14 : 5;
      stage.velocity += (target - stage.velocity) * (1 - Math.exp(-rate * dt));
      if (Math.abs(stage.velocity) < 0.0005) stage.velocity = 0;
    };

    // One clock for Lenis and GSAP. Lag smoothing would let the two drift apart.
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      instance?.destroy();
      setLenis(null);
      stage.velocity = 0;
    };
  }, [reduced]);

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>;
}
