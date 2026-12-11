"use client";

import { useCartStore } from "@/lib/store/cartStore";
import { useProductStore } from "@/lib/store/productStore";
import { useUiStore } from "@/lib/store/uiStore";
import type { Order } from "@/types";

/**
 * Adds a past order's items back to the cart, capped at current stock.
 * Returns the number of units added (0 when nothing is available anymore).
 */
export function useReorder() {
  return (order: Order): number => {
    const products = useProductStore.getState().products;
    const { addItem } = useCartStore.getState();
    let added = 0;
    for (const item of order.items) {
      const product = products.find((p) => p.id === item.productId && p.isActive);
      const stock = product?.stock[item.size] ?? 0;
      if (stock > 0) added += addItem(item.productId, item.size, item.quantity, stock);
    }
    if (added > 0) useUiStore.getState().setCartOpen(true);
    return added;
  };
}
