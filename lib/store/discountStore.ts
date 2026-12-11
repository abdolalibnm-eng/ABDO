"use client";

import { create } from "zustand";
import { repositories } from "@/lib/repositories";
import type { DiscountCode } from "@/types";
import type { LoadStatus } from "./productStore";

interface DiscountState {
  discounts: DiscountCode[];
  status: LoadStatus;
  load: (force?: boolean) => Promise<void>;
  save: (discount: DiscountCode) => Promise<void>;
  toggle: (code: string) => Promise<void>;
  remove: (code: string) => Promise<void>;
}

export const useDiscountStore = create<DiscountState>()((set, get) => ({
  discounts: [],
  status: "idle",

  load: async (force = false) => {
    if (!force && (get().status === "loading" || get().status === "ready")) return;
    if (get().status !== "ready") set({ status: "loading" });
    try {
      const discounts = await repositories.discounts.list();
      set({ discounts, status: "ready" });
    } catch {
      set({ status: "error" });
    }
  },

  save: async (discount) => {
    const saved = await repositories.discounts.save(discount);
    set((state) => {
      const exists = state.discounts.some((d) => d.code === saved.code);
      return {
        discounts: exists
          ? state.discounts.map((d) => (d.code === saved.code ? saved : d))
          : [saved, ...state.discounts],
      };
    });
  },

  toggle: async (code) => {
    const current = get().discounts.find((d) => d.code === code);
    if (!current) return;
    await get().save({ ...current, isActive: !current.isActive });
  },

  remove: async (code) => {
    await repositories.discounts.remove(code);
    set((state) => ({ discounts: state.discounts.filter((d) => d.code !== code) }));
  },
}));
