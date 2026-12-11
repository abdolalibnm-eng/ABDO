"use client";

import { useEffect, useState } from "react";

/**
 * Keeps an overlay mounted during its exit transition.
 * `mounted` controls rendering, `visible` drives the CSS open/closed classes.
 */
export function usePresence(open: boolean, durationMs = 300) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      // Next frame so the closed styles paint before transitioning to open.
      const raf = window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => setVisible(true)),
      );
      return () => window.cancelAnimationFrame(raf);
    }
    setVisible(false);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(() => setMounted(false), reduce ? 0 : durationMs);
    return () => window.clearTimeout(id);
  }, [open, durationMs]);

  return { mounted, visible };
}
