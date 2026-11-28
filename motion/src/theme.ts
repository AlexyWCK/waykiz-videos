// Everything a reel may change without touching the engine: colours, font, bands, frame rate.
// The format is fixed: an Instagram reel, 1080 x 1920. A reel overrides any of these in its reel.json under "theme".
export const W = 1080;
export const H = 1920;

/** La DA d'evorating.com (variables CSS du site, nov. 2026) : bleu #0066FF, encre #0B0D12, sombre #08080C, Poppins. */
export const BRAND = {
  blue: "#0066FF", blueDark: "#0052CC", blueLight: "#6EA8FF", blueSoft: "#EEF4FF",
  ink: "#0B0D12", dark: "#08080C", darkSoft: "#0E0E17", line: "rgba(255,255,255,0.12)", muted: "#A1A1AA",
  good: "#22C55E", bad: "#FF4D5A",
  font: "Poppins, system-ui, sans-serif",
};

export type Theme = {
  fps: number;
  ground: string; // background colour (top of the gradient)
  groundLow: string; // background colour at the bottom
  grid: string; // colour of the floor grid under the stage (transparent to hide it)
  ink: string; // caption words (already said and being said): never grey
  dim: string; // secondary text in scenes
  card: string; // panels in scenes
  font: string;
  caption: {
    size: number;
    top: number;
    bottom: number;
    width: number;
    lead: number; // the caption shows a word this many seconds before it is heard
    weight: number; // words already said
    activeWeight: number; // the word being said
    /** "pilule" : 2 à 4 mots en majuscules dans une pastille bleue, en bas (le plus lisible) ; "ligne" : la phrase entière, mot à mot */
    style?: "pilule" | "ligne" | "film" | "boite" | "pop" | "aucun" | "aucun";
    pill?: number; // hauteur (y) de la pastille
  };
  /** the key word of a caption line turns to this colour with a small bounce ("none": it stays white) */
  marker: { color: string; delay: number; draw: number; style: "color" | "none" };
  stage: { top: number; bottom: number; width: number };
  handover: number; // seconds of crossfade between two scenes
};

export const theme: Theme = {
  fps: 30,
  ground: "#03060D",
  groundLow: "#0A1430",
  grid: "rgba(90,140,255,0.16)",
  ink: "#FFFFFF",
  dim: "rgba(255,255,255,0.68)",
  card: "#0F1730",
  font: "Poppins, system-ui, sans-serif",
  // sous-titre façon court-métrage : une phrase, en haut, sobre, mot clé en jaune
  caption: { size: 54, top: 250, bottom: 1560, width: 900, lead: 0.06, weight: 600, activeWeight: 800, style: "film", pill: 1330 },
  marker: { color: "#6EA8FF", delay: 2, draw: 6, style: "color" },
  stage: { top: 545, bottom: 1375, width: 1000 },
  handover: 0.3,
};

export function withOverrides(base: Theme, over?: Partial<Theme>): Theme {
  if (!over) return base;
  return {
    ...base,
    ...over,
    caption: { ...base.caption, ...(over.caption ?? {}) },
    marker: { ...base.marker, ...(over.marker ?? {}) },
    stage: { ...base.stage, ...(over.stage ?? {}) },
  };
}
