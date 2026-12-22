import { themes, type ThemeId } from "./themes";

/**
 * Per-frame state shared by the DOM and the WebGL canvas.
 *
 * Deliberately a plain mutable object, not React state: these values change
 * every frame, and routing them through React would re-render the tree at
 * 60-120 Hz.
 */
export const stage = {
  /** 0..3, fractional while morphing between two formations. */
  formation: 0,
  /** Damped scroll speed, squashed to -1..1. Independent of screen and refresh rate. */
  velocity: 0,
  theme: "white" as ThemeId,
  /** False while the project models own the screen and the tile sculpture steps out. */
  tiles: true,
  /** -1 = key light from the left, 1 = from the right, so shadows fall away from the text. */
  lightSide: -1,
  /** Set by the 3D scene while the pointer is over a tile. */
  overTile: false,
  reducedMotion: false,
};

/** Retints page and scene together. */
export function setTheme(id: ThemeId) {
  if (stage.theme === id) return;
  stage.theme = id;
  const root = document.documentElement.style;
  const t = themes[id];
  root.setProperty("--ground", t.ground);
  root.setProperty("--ink", t.ink);
  root.setProperty("--accent", t.accent);
  root.setProperty("--on-accent", t.onAccent);
}

/* ---- section -> formation --------------------------------------------- */

const progress = new Map<number, number>();

/** Each section after the first contributes 0..1; the sum is the formation. */
export function setSectionProgress(index: number, value: number) {
  progress.set(index, value);
  let sum = 0;
  progress.forEach((v) => (sum += v));
  stage.formation = sum;
}

export function clearSectionProgress(index: number) {
  progress.delete(index);
  setSectionProgress(-1, 0);
}
