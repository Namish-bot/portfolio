/**
 * A slot is an empty box in the page that a 3D model stands in. The model reads
 * the box's position every frame, so CSS decides the layout and the 3D follows,
 * on any screen size, inside one shared canvas.
 */
export type Slot = {
  el: HTMLElement;
  /** On screen, or close to it. Models skip all work while this is false. */
  active: boolean;
  /** Turn from dragging, in radians, with momentum. */
  spin: number;
  spinSpeed: number;
  pitch: number;
  dragging: boolean;
  /** Pointer inside the box, -1..1, and whether it is there at all. */
  px: number;
  py: number;
  over: boolean;
};

export const slots = new Map<string, Slot>();
