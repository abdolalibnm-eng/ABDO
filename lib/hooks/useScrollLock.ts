"use client";

import { useEffect } from "react";

let lockCount = 0;

/** Locks body scroll while active. Reference-counted for stacked overlays. */
export function useScrollLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    lockCount += 1;
    const { body, documentElement } = document;
    if (lockCount === 1) {
      const scrollbar = window.innerWidth - documentElement.clientWidth;
      body.style.overflow = "hidden";
      if (scrollbar > 0) body.style.paddingInlineEnd = `${scrollbar}px`;
    }
    return () => {
      lockCount -= 1;
      if (lockCount === 0) {
        body.style.overflow = "";
        body.style.paddingInlineEnd = "";
      }
    };
  }, [active]);
}
