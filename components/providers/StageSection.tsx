"use client";

import { useRef, type ReactNode } from "react";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { clearSectionProgress, setSectionProgress } from "@/lib/stage";

/**
 * Ties a page section to a formation of the sculpture. As section N scrolls in,
 * the tiles morph from formation N-1 to N. Index 0 is the opening state.
 */
export function StageSection({
  index, id, className, children,
}: {
  index: 0 | 1 | 2 | 3;
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(() => {
    if (index === 0) return;
    // useGSAP reverts (kills) this trigger on unmount.
    ScrollTrigger.create({
      trigger: ref.current,
      start: "top 92%",
      end: "top 18%",
      onUpdate: (self) => setSectionProgress(index, self.progress),
      onRefresh: (self) => setSectionProgress(index, self.progress),
    });
    return () => clearSectionProgress(index);
  }, { scope: ref, dependencies: [index] });

  return (
    <section ref={ref} id={id} className={className}>
      {children}
    </section>
  );
}
