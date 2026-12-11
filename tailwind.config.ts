import type { Config } from "tailwindcss";
import { colors } from "./lib/design-tokens";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    colors: {
      transparent: "transparent",
      current: "currentColor",
      ...colors,
    },
    borderRadius: {
      none: "0px",
      sm: "2px",
      DEFAULT: "3px",
      md: "4px",
      full: "9999px",
    },
    fontFamily: {
      sans: ["var(--font-sans)", "system-ui", "sans-serif"],
    },
    extend: {
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
        display: ["clamp(3rem, 9vw, 8.5rem)", { lineHeight: "0.92", letterSpacing: "-0.04em" }],
      },
      letterSpacing: {
        label: "0.2em",
        wordmark: "0.42em",
      },
      // The fixed header = optional announcement bar (--announce-h) + the 4rem nav row.
      height: { header: "calc(4rem + var(--announce-h, 0px))", "header-row": "4rem" },
      spacing: { header: "calc(4rem + var(--announce-h, 0px))" },
      transitionTimingFunction: {
        DEFAULT: "cubic-bezier(0.16, 1, 0.3, 1)",
        out: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      transitionDuration: { DEFAULT: "200ms" },
      keyframes: {
        shimmer: {
          "0%": { opacity: "0.5" },
          "50%": { opacity: "1" },
          "100%": { opacity: "0.5" },
        },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "slide-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        shimmer: "shimmer 1.6s ease-in-out infinite",
        "fade-in": "fade-in 300ms cubic-bezier(0.16, 1, 0.3, 1) both",
        "slide-up": "slide-up 300ms cubic-bezier(0.16, 1, 0.3, 1) both",
      },
      aspectRatio: { product: "3 / 4" },
      maxWidth: { site: "90rem" },
    },
  },
  plugins: [],
};

export default config;
