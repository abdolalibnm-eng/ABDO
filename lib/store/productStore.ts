"use client";

import { create } from "zustand";
import { repositories } from "@/lib/repositories";
import type { BulkPriceChange, BulkProductAction, Product, StockBySize } from "@/types";

export type LoadStatus = "idle" | "loading" | "ready" | "error";

interface ProductState {
  products: Product[];
  status: LoadStatus;
  /** Loads once; subsequent calls are no-ops unless `force` is set. */
  load: (force?: boolean) => Promise<void>;
  save: (product: Product) => Promise<Product>;
  removeMany: (ids: string[]) => Promise<void>;
  setStock: (id: string, stock: StockBySize) => Promise<void>;
  setPrice: (id: string, price: number, compareAtPrice: number | null) => Promise<void>;
  /** Bulk writes reload the catalog afterwards so every row reflects the database. */
  bulkSetPrices: (changes: BulkPriceChange[]) => Promise<number>;
  bulkAction: (ids: string[], action: BulkProductAction, quantity?: number) => Promise<number>;
}

/**
 * In-memory view of the catalog. Persistence is delegated to the product
 * repository (Supabase), so swapping backends never touches this store.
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

  removeMany: async (ids) => {
    await repositories.products.removeMany(ids);
    const gone = new Set(ids);
    set((state) => ({ products: state.products.filter((p) => !gone.has(p.id)) }));
  },

  setStock: async (id, stock) => {
    const updated = await repositories.products.setStock(id, stock);
    set((state) => ({ products: state.products.map((p) => (p.id === id ? updated : p)) }));
  },

  setPrice: async (id, price, compareAtPrice) => {
    const updated = await repositories.products.setPrice(id, price, compareAtPrice);
    set((state) => ({ products: state.products.map((p) => (p.id === id ? updated : p)) }));
  },

  bulkSetPrices: async (changes) => {
    const count = await repositories.products.bulkSetPrices(changes);
    await get().load(true);
    return count;
  },

  bulkAction: async (ids, action, quantity) => {
    const count = await repositories.products.bulkAction(ids, action, quantity);
    await get().load(true);
    return count;
  },
}));

/** Only active products are visible on the storefront. */
export const selectActiveProducts = (s: ProductState) => s.products.filter((p) => p.isActive);
