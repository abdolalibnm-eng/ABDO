"use client";

import { useMemo } from "react";
import { useCartStore } from "@/lib/store/cartStore";
import { useDiscountStore } from "@/lib/store/discountStore";
import { useProductStore } from "@/lib/store/productStore";
import { evaluateDiscount, type DiscountEvaluation } from "@/lib/utils/discount";
import type { CartItem, Product } from "@/types";

export interface CartLine extends CartItem {
  product: Product | null;
  /** Units currently in stock for this product + size. */
  available: number;
  /** "ok" | product gone/inactive/size empty | quantity above stock */
  state: "ok" | "unavailable" | "reduced";
  lineTotal: number;
}

export interface CartSummary {
  lines: CartLine[];
  count: number;
  subtotal: number;
  discount: number;
  total: number;
  discountEvaluation: DiscountEvaluation | null;
  hasIssues: boolean;
}

/** Joins cart lines with live product data and computes totals. */
export function useCart(): CartSummary {
  const items = useCartStore((s) => s.items);
  const discountCode = useCartStore((s) => s.discountCode);
  const products = useProductStore((s) => s.products);
  const lookups = useDiscountStore((s) => s.lookups);

  return useMemo(() => {
    const lines: CartLine[] = [...items]
      .sort((a, b) => a.addedAt.localeCompare(b.addedAt))
      .map((item) => {
        const product = products.find((p) => p.id === item.productId) ?? null;
        const available = product && product.isActive ? product.stock[item.size] : 0;
        const state: CartLine["state"] =
          available === 0 ? "unavailable" : item.quantity > available ? "reduced" : "ok";
        return {
          ...item,
          product,
          available,
          state,
          lineTotal: product ? product.price * item.quantity : 0,
        };
      });

    const valid = lines.filter((l) => l.state === "ok");
    const subtotal = valid.reduce((s, l) => s + l.lineTotal, 0);
    // Codes are checked through lookup_discount(); until the answer arrives there is no evaluation.
    const known = discountCode ? discountCode in lookups : false;
    const discountEvaluation = discountCode && known ? evaluateDiscount(lookups[discountCode], subtotal) : null;
    const discount = discountEvaluation?.ok ? discountEvaluation.amount : 0;

    return {
      lines,
      count: items.reduce((s, i) => s + i.quantity, 0),
      subtotal,
      discount,
      total: subtotal - discount,
      discountEvaluation,
      hasIssues: lines.some((l) => l.state !== "ok"),
    };
  }, [items, discountCode, products, lookups]);
}
