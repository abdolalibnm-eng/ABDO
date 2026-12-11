"use client";

import { create } from "zustand";
import { STORE_CONFIG } from "@/lib/config";
import { repositories } from "@/lib/repositories";
import type { StoreSettings } from "@/types";
import type { LoadStatus } from "./productStore";

/** Used until the store_settings row has loaded (and if Supabase is unreachable). */
export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  whatsappNumber: STORE_CONFIG.whatsappNumber,
  announcement: { en: "", ar: "" },
  deliveryFee: 0,
  freeDeliveryThreshold: null,
  catalogVersion: "",
};

interface StoreSettingsState {
  settings: StoreSettings;
  status: LoadStatus;
  load: (force?: boolean) => Promise<void>;
  /** Applies a row received over Realtime. */
  apply: (settings: StoreSettings) => void;
  save: (settings: Omit<StoreSettings, "catalogVersion">) => Promise<StoreSettings>;
}

/**
 * Owner-editable store settings (WhatsApp number, announcement bar, delivery
 * fee). Not persisted in the browser: the database row is the source of truth.
 */
export const useStoreSettingsStore = create<StoreSettingsState>()((set, get) => ({
  settings: DEFAULT_STORE_SETTINGS,
  status: "idle",

  load: async (force = false) => {
    if (!force && (get().status === "loading" || get().status === "ready")) return;
    if (get().status !== "ready") set({ status: "loading" });
    try {
      set({ settings: await repositories.settings.get(), status: "ready" });
    } catch {
      set({ status: get().status === "ready" ? "ready" : "error" });
    }
  },

  apply: (settings) => set({ settings, status: "ready" }),

  save: async (input) => {
    const saved = await repositories.settings.save(input);
    set({ settings: saved, status: "ready" });
    return saved;
  },
}));
