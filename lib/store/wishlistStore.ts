"use client";

import { create } from "zustand";
import { repositories } from "@/lib/repositories";
import { useAuthStore } from "./authStore";
import type { LoadStatus } from "./productStore";

interface WishlistState {
  productIds: string[];
  status: LoadStatus;
  load: () => Promise<void>;
  /** Returns "login" when there is no signed-in customer to save it to. */
  toggle: (productId: string) => Promise<"added" | "removed" | "login">;
  reset: () => void;
}

export const useWishlistStore = create<WishlistState>()((set, get) => ({
  productIds: [],
  status: "idle",

  load: async () => {
    const user = useAuthStore.getState().user;
    if (!user) return set({ productIds: [], status: "idle" });
    set({ status: "loading" });
    try {
      set({ productIds: await repositories.customers.getWishlist(user.id), status: "ready" });
    } catch {
      set({ status: "error" });
    }
  },

  toggle: async (productId) => {
    const user = useAuthStore.getState().user;
    if (!user) return "login";
    const has = get().productIds.includes(productId);
    // Optimistic update, rolled back on failure.
    set((s) => ({ productIds: has ? s.productIds.filter((id) => id !== productId) : [productId, ...s.productIds] }));
    try {
      if (has) await repositories.customers.removeFromWishlist(user.id, productId);
      else await repositories.customers.addToWishlist(user.id, productId);
      return has ? "removed" : "added";
    } catch (err) {
      set((s) => ({ productIds: has ? [productId, ...s.productIds] : s.productIds.filter((id) => id !== productId) }));
      throw err;
    }
  },

  reset: () => set({ productIds: [], status: "idle" }),
}));
