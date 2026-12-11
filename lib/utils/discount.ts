import type { DiscountCode } from "@/types";

export type DiscountEvaluation =
  | { ok: true; amount: number; code: DiscountCode }
  | { ok: false; reason: "notFound" | "inactive" | "minOrder"; minOrder?: number };

export function normalizeCode(code: string): string {
  return code.trim().toUpperCase();
}

/** Pure function: computes the discount for a subtotal, never exceeding it. */
export function evaluateDiscount(
  code: DiscountCode | undefined | null,
  subtotal: number,
): DiscountEvaluation {
  if (!code) return { ok: false, reason: "notFound" };
  if (!code.isActive) return { ok: false, reason: "inactive" };
  if (code.minOrder && subtotal < code.minOrder) {
    return { ok: false, reason: "minOrder", minOrder: code.minOrder };
  }
  const raw = code.type === "percent" ? Math.round((subtotal * code.value) / 100) : code.value;
  return { ok: true, amount: Math.max(0, Math.min(raw, subtotal)), code };
}
