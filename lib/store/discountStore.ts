"use client";

import { create } from "zustand";
import { repositories } from "@/lib/repositories";
import { normalizeCode } from "@/lib/utils/discount";
import type { DiscountCode } from "@/types";
import type { LoadStatus } from "./productStore";

interface DiscountState {
  /** Admin list (empty for shoppers: RLS hides the table). */
  discounts: DiscountCode[];
  status: LoadStatus;
  /** Shopper lookups by code: DiscountCode, or null when the code does not exist. */
  lookups: Record<string, DiscountCode | null>;
  load: (force?: boolean) => Promise<void>;
  /** Looks one code up through the lookup_discount() RPC (cached). */
  lookup: (code: string, force?: boolean) => Promise<DiscountCode | null>;
  save: (discount: DiscountCode, isNew: boolean) => Promise<void>;
  toggle: (code: string) => Promise<void>;
  remove: (code: string) => Promise<void>;
  reset: () => void;
}

export const useDiscountStore = create<DiscountState>()((set, get) => ({
  discounts: [],
  status: "idle",
  lookups: {},

  load: async (force = false) => {
    if (!force && (get().status === "loading" || get().status === "ready")) return;
    if (get().status !== "ready") set({ status: "loading" });
    try {
      set({ discounts: await repositories.discounts.list(), status: "ready" });
    } catch {
      set({ status: "error" });
    }
  },

  lookup: async (raw, force = false) => {
    const code = normalizeCode(raw);
    if (!force && code in get().lookups) return get().lookups[code] ?? null;
    const found = await repositories.discounts.lookup(code);
    set((s) => ({ lookups: { ...s.lookups, [code]: found } }));
    return found;
  },

  save: async (discount, isNew) => {
    const saved = await repositories.discounts.save(discount, isNew);
    set((state) => ({
      discounts: isNew
        ? [saved, ...state.discounts]
        : state.discounts.map((d) => (d.code === saved.code ? saved : d)),
      lookups: { ...state.lookups, [saved.code]: saved },
    }));
  },

  toggle: async (code) => {
    const current = get().discounts.find((d) => d.code === code);
    if (!current) return;
    await get().save({ ...current, isActive: !current.isActive }, false);
  },

  remove: async (code) => {
    await repositories.discounts.remove(code);
    set((state) => ({
      discounts: state.discounts.filter((d) => d.code !== code),
      lookups: { ...state.lookups, [code]: null },
    }));
  },

  reset: () => set({ discounts: [], status: "idle" }),
}));
