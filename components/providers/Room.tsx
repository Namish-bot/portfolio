"use client";

import { useRef, type ReactNode } from "react";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { setTheme, stage } from "@/lib/stage";
import type { ThemeId } from "@/lib/themes";

/** While this block holds the middle of the screen, the page takes its colours. */
export function Room({
  theme, tiles = false, className, children,
}: {
  theme: ThemeId;
  /** Whether the tile sculpture is on stage here. */
  tiles?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    ScrollTrigger.create({
      trigger: ref.current,
      start: "top 55%",
      end: "bottom 55%",
      onToggle: ({ isActive }) => {
        if (!isActive) return;
        setTheme(theme);
        stage.tiles = tiles;
      },
    });
  }, { scope: ref, dependencies: [theme, tiles] });
  return <div ref={ref} className={className}>{children}</div>;
}
