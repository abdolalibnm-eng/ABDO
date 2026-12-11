/**
 * Single source of truth for the ZAZA SHOP design system.
 * Consumed by tailwind.config.ts (utility classes) and by the few
 * places that need raw values in JS (e.g. Recharts strokes).
 * Components must use the Tailwind token classes, never hex values.
 */
export const colors = {
  bg: "#0B0B0D",
  surface: "#141417",
  elevated: "#1C1C20",
  fg: "#F5F5F7",
  muted: "#8E8E93",
  accent: "#C8C8CC",
  danger: "#B4574F",
  line: "rgba(255,255,255,0.08)",
  "line-strong": "rgba(255,255,255,0.16)",
  scrim: "rgba(0,0,0,0.6)",
} as const;

export type ColorToken = keyof typeof colors;
