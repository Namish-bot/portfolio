export type ThemeId = "white" | "olive" | "gold";

export type Theme = {
  ground: string;   // plaster wall and page
  ink: string;      // DOM text; at least 4.5:1 on ground
  accent: string;   // buttons and rules
  onAccent: string; // text on accent
  tile: string;     // glaze body
  fleck: string;    // iron speckle, and the edges where the glaze breaks thin
  key: string;      // key light
  heatLow: string;
  heatHigh: string;
};

/** Three rooms: white plaster, olive and gold. Sections choose one. */
export const themes: Record<ThemeId, Theme> = {
  white: { ground: "#f3f3ec", ink: "#2a3012", accent: "#4f5a24", onAccent: "#ffffff", tile: "#54641f", fleck: "#e2bd55", key: "#fffaf0", heatLow: "#c98304", heatHigh: "#ffe48a" },
  olive: { ground: "#515c26", ink: "#fbfaf1", accent: "#e8c04a", onAccent: "#2a3012", tile: "#54641f", fleck: "#e2bd55", key: "#fff6dc", heatLow: "#c98304", heatHigh: "#ffe48a" },
  gold:  { ground: "#dcb23a", ink: "#2a2a08", accent: "#3d4719", onAccent: "#ffffff", tile: "#54641f", fleck: "#fff3c4", key: "#fff8e4", heatLow: "#ffffff", heatHigh: "#ffffff" },
};
