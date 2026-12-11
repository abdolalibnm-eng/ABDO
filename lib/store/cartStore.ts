"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CartItem, Size } from "@/types";

interface CartState {
  items: CartItem[];
  discountCode: string | null;
  /**
   * Adds `quantity` units, never exceeding `maxStock` for that line.
   * Returns the number of units actually added (0 if already at max).
   */
  addItem: (productId: string, size: Size, quantity: number, maxStock: number) => number;
  setQuantity: (productId: string, size: Size, quantity: number, maxStock: number) => void;
  removeItem: (productId: string, size: Size) => void;
  /** Replaces all lines (used after a stock re-validation). */
  replaceItems: (items: CartItem[]) => void;
  applyDiscountCode: (code: string) => void;
  removeDiscountCode: () => void;
  clear: () => void;
}

const same = (item: CartItem, productId: string, size: Size) =>
  item.productId === productId && item.size === size;

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      discountCode: null,

      addItem: (productId, size, quantity, maxStock) => {
        const existing = get().items.find((i) => same(i, productId, size));
        const current = existing?.quantity ?? 0;
        const next = Math.min(current + quantity, maxStock);
        const added = Math.max(0, next - current);
        if (added === 0) return 0;
        set((state) => ({
          items: existing
            ? state.items.map((i) => (same(i, productId, size) ? { ...i, quantity: next } : i))
            : [...state.items, { productId, size, quantity: next, addedAt: new Date().toISOString() }],
        }));
        return added;
      },

      setQuantity: (productId, size, quantity, maxStock) => {
        const clamped = Math.max(1, Math.min(quantity, maxStock));
        set((state) => ({
          items: state.items.map((i) => (same(i, productId, size) ? { ...i, quantity: clamped } : i)),
        }));
      },

      removeItem: (productId, size) =>
        set((state) => ({ items: state.items.filter((i) => !same(i, productId, size)) })),

      replaceItems: (items) => set({ items }),

      applyDiscountCode: (code) => set({ discountCode: code.trim().toUpperCase() }),
      removeDiscountCode: () => set({ discountCode: null }),
      clear: () => set({ items: [], discountCode: null }),
    }),
    {
      name: "zaza:cart",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ items: s.items, discountCode: s.discountCode }),
      skipHydration: true,
    },
  ),
);

export const selectCartCount = (s: CartState) => s.items.reduce((sum, i) => sum + i.quantity, 0);
