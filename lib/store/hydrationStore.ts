"use client";

import { create } from "zustand";

/** Flips to true once persisted client state has been read after mount. */
export const useHydrationStore = create<{ hydrated: boolean; setHydrated: () => void }>()((set) => ({
  hydrated: false,
  setHydrated: () => set({ hydrated: true }),
}));

export const useHydrated = () => useHydrationStore((s) => s.hydrated);
