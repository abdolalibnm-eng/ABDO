import type { StoreSettings } from "@/types";

type DeliveryRules = Pick<StoreSettings, "deliveryFee" | "freeDeliveryThreshold">;

/**
 * Delivery fee for an order worth `amount` MAD after discount.
 * Mirrors the rule in place_order() (supabase/schema.sql), which has the final say.
 */
export function deliveryFeeFor(rules: DeliveryRules, amount: number): number {
  if (amount <= 0) return 0;
  if (rules.freeDeliveryThreshold !== null && amount >= rules.freeDeliveryThreshold) return 0;
  return rules.deliveryFee;
}

/** MAD still needed to unlock free delivery, or null when not applicable. */
export function amountUntilFreeDelivery(rules: DeliveryRules, amount: number): number | null {
  if (rules.deliveryFee === 0 || rules.freeDeliveryThreshold === null || amount <= 0) return null;
  const remaining = rules.freeDeliveryThreshold - amount;
  return remaining > 0 ? remaining : null;
}
