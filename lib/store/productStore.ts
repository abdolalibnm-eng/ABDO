"use client";

import { create } from "zustand";
import { repositories } from "@/lib/repositories";
import type { Product, StockBySize } from "@/types";

export type LoadStatus = "idle" | "loading" | "ready" | "error";

interface ProductState {
  products: Product[];
  status: LoadStatus;
  /** Loads once; subsequent calls are no-ops unless `force` is set. */
  load: (force?: boolean) => Promise<void>;
  save: (product: Product) => Promise<Product>;
  remove: (id: string) => Promise<void>;
  setStock: (id: string, stock: StockBySize) => Promise<void>;
}

/**
 * In-memory view of the catalog. Persistence is delegated to the product
 * repository (LocalStorage today, Supabase tomorrow), so swapping backends
 * never touches this store.
 */
export const useProductStore = create<ProductState>()((set, get) => ({
  products: [],
  status: "idle",

  load: async (force = false) => {
    if (!force && (get().status === "loading" || get().status === "ready")) return;
    if (get().status !== "ready") set({ status: "loading" });
    try {
      const products = await repositories.products.list();
      set({ products, status: "ready" });
    } catch {
      set({ status: "error" });
    }
  },

  save: async (product) => {
    const saved = await repositories.products.save(product);
    set((state) => {
      const exists = state.products.some((p) => p.id === saved.id);
      return {
        products: exists
          ? state.products.map((p) => (p.id === saved.id ? saved : p))
          : [saved, ...state.products],
      };
    });
    return saved;
  },

  remove: async (id) => {
    await repositories.products.remove(id);
    set((state) => ({ products: state.products.filter((p) => p.id !== id) }));
  },

  setStock: async (id, stock) => {
    const updated = await repositories.products.setStock(id, stock);
    set((state) => ({ products: state.products.map((p) => (p.id === id ? updated : p)) }));
  },
}));

/** Only active products are visible on the storefront. */
export const selectActiveProducts = (s: ProductState) => s.products.filter((p) => p.isActive);
