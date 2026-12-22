"use client";

import { useEffect, useRef, useState } from "react";
import { motion, type Transition } from "framer-motion";
import { gsap } from "@/lib/gsap";
import { stage } from "@/lib/stage";
import { useReducedMotion } from "@/hooks/useReducedMotion";

type Mode = "dot" | "link" | "label" | "tile" | "grab";

const shapes: Record<Mode, { width: number; height: number; borderRadius: number; opacity: number; backgroundColor: string }> = {
  dot:   { width: 14, height: 14, borderRadius: 7, opacity: 1, backgroundColor: "rgba(255,255,255,1)" },
  link:  { width: 64, height: 64, borderRadius: 32, opacity: 1, backgroundColor: "rgba(255,255,255,1)" },
  label: { width: 96, height: 96, borderRadius: 48, opacity: 1, backgroundColor: "rgba(255,255,255,1)" },
  grab:  { width: 54, height: 54, borderRadius: 27, opacity: 1, backgroundColor: "rgba(255,255,255,0)" }, // open ring, so the model stays visible
  tile:  { width: 26, height: 26, borderRadius: 3, opacity: 1, backgroundColor: "rgba(255,255,255,1)" }, // squares off over the sculpture
};

const spring: Transition = { type: "spring", stiffness: 420, damping: 30, mass: 0.6 };

/**
 * Position and shape are separate on purpose. The outer node is written straight
 * from the pointer event with no easing, so the cursor never trails the hand.
 * Only the inner shape springs.
 *
 * Any <a> or <button> expands it. For more control:
 *   data-cursor="magnet"       the dot leans toward the element's centre
 *   data-cursor-label="Open"   the dot grows and shows the text
 *   data-cursor="grab"         an open ring, for models that can be turned
 *   data-cursor="off"          the element is ignored
 */
export function CustomCursor() {
  const outer = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [mode, setMode] = useState<Mode>("dot");
  const [label, setLabel] = useState("");
  const reduced = useReducedMotion();

  // Real mice and trackpads only. Touch keeps its native behaviour.
  useEffect(() => {
    const m = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setEnabled(m.matches);
    sync();
    m.addEventListener("change", sync);
    return () => m.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    root.classList.add("has-cursor");

    let hovered: HTMLElement | null = null;
    let seen = false;
    const pull = { amount: 0 };
    const at = { x: 0, y: 0 };

    const place = () => {
      let { x, y } = at;
      if (hovered && pull.amount > 0) {
        const r = hovered.getBoundingClientRect();
        x += (r.left + r.width / 2 - x) * pull.amount;
        y += (r.top + r.height / 2 - y) * pull.amount;
      }
      if (outer.current) outer.current.style.transform = `translate3d(${x}px,${y}px,0)`;
    };

    const setHovered = (el: HTMLElement | null) => {
      if (el === hovered) return;
      hovered = el;
      const text = el?.dataset.cursorLabel ?? "";
      if (text) setLabel(text);
      setMode(el ? (text ? "label" : el.dataset.cursor === "grab" ? "grab" : "link") : stage.overTile ? "tile" : "dot");
      gsap.killTweensOf(pull);
      if (el?.dataset.cursor === "magnet") {
        gsap.to(pull, { amount: 0.4, duration: 0.3, ease: "power2.out", onUpdate: place });
      } else {
        pull.amount = 0;
      }
    };

    const find = (t: EventTarget | null) => {
      const el = t instanceof Element
        ? t.closest<HTMLElement>("[data-cursor],[data-cursor-label],a,button")
        : null;
      return el?.dataset.cursor === "off" ? null : el;
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      at.x = e.clientX;
      at.y = e.clientY;
      setHovered(find(e.target));
      place();
      if (!seen) {
        seen = true;
        setVisible(true);
      }
    };
    const leave = () => {
      seen = false;
      setVisible(false);
      setHovered(null);
    };
    const down = () => setPressed(true);
    const up = () => setPressed(false);

    // Tiles report through the stage, and content can slide under a still pointer.
    let wasOver = false;
    let frame = 0;
    const tick = () => {
      if (seen && Math.abs(stage.velocity) > 0.01 && frame++ % 6 === 0) {
        setHovered(find(document.elementFromPoint(at.x, at.y)));
      }
      if (stage.overTile !== wasOver) {
        wasOver = stage.overTile;
        if (!hovered) setMode(wasOver ? "tile" : "dot");
      }
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    root.addEventListener("pointerleave", leave);
    gsap.ticker.add(tick);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      root.removeEventListener("pointerleave", leave);
      gsap.ticker.remove(tick);
      gsap.killTweensOf(pull);
      root.classList.remove("has-cursor");
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={outer}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-50 mix-blend-difference will-change-transform"
    >
      <motion.div
        initial={false}
        animate={{ ...shapes[mode], opacity: visible ? 1 : 0, scale: pressed ? 0.78 : 1 }}
        transition={reduced ? { duration: 0 } : spring}
        style={{ x: "-50%", y: "-50%" }}
        className="flex items-center justify-center border-2 border-white"
      >
        <motion.span
          animate={{ opacity: mode === "label" ? 1 : 0 }}
          transition={{ duration: 0.15 }}
          className="whitespace-nowrap text-sm font-semibold text-black"
        >
          {label}
        </motion.span>
      </motion.div>
    </div>
  );
}
