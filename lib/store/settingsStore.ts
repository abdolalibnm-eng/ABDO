"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { LOCALE_COOKIE, STORE_CONFIG } from "@/lib/config";
import { dirFor } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/types";

/**
 * Persisted user preferences. The active locale used for rendering lives in
 * LocaleProvider (seeded by the server cookie); this store remembers the
 * choice in LocalStorage and restores the cookie if it was cleared.
 */
interface SettingsState {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

export function applyLocaleToDocument(locale: Locale): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = locale;
  document.documentElement.dir = dirFor(locale);
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      locale: STORE_CONFIG.defaultLocale,
      setLocale: (locale) => set({ locale }),
    }),
    {
      name: "zaza:settings",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ locale: s.locale }),
      // Rehydrated manually after mount (see StoreBootstrap) to avoid SSR mismatches.
      skipHydration: true,
    },
  ),
);
