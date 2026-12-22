"use client";

import { useEffect, useRef } from "react";
import { slots, type Slot } from "@/lib/slots";

/** The box a 3D model stands in. Dragging sideways turns the model. */
export function ModelSlot({ id, label, className = "" }: { id: string; label: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current!;
    const slot: Slot = {
      el, active: false, spin: 0, spinSpeed: 0, pitch: 0, dragging: false, px: 0, py: 0, over: false,
    };
    slots.set(id, slot);
    let x = 0, y = 0;

    const down = (e: PointerEvent) => {
      slot.dragging = true;
      x = e.clientX;
      y = e.clientY;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      slot.px = ((e.clientX - r.left) / r.width) * 2 - 1;
      slot.py = -(((e.clientY - r.top) / r.height) * 2 - 1);
      slot.over = e.pointerType === "mouse";
      if (!slot.dragging) return;
      slot.spinSpeed = (e.clientX - x) * 0.6;
      slot.spin += (e.clientX - x) * 0.009;
      slot.pitch = Math.max(-0.5, Math.min(0.7, slot.pitch + (e.clientY - y) * 0.005));
      x = e.clientX;
      y = e.clientY;
    };
    const up = () => (slot.dragging = false);
    const leave = () => (slot.over = false);

    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", leave);
    return () => {
      slots.delete(id);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("pointerleave", leave);
    };
  }, [id]);

  // pan-y: a vertical swipe on a phone still scrolls the page.
  return (
    <div ref={ref} role="img" aria-label={label} data-cursor="grab"
      className={`touch-pan-y select-none ${className}`} />
  );
}
