import { repositories, RepositoryError } from "@/lib/repositories";
import { normalizeMoroccanPhone } from "@/lib/utils/phone";
import type { CartItem, Customer, Locale, StockIssue } from "@/types";

export interface PlaceOrderInput {
  items: CartItem[];
  customer: Customer;
  discountCode: string | null;
  locale: Locale;
}

export type PlaceOrderResult =
  | { ok: true; orderId: string; accessToken: string }
  | { ok: false; reason: "empty" }
  | { ok: false; reason: "stock"; issues: StockIssue[] }
  | { ok: false; reason: "invalid" | "network" | "unknown" };

/**
 * Places a cash-on-delivery order through the place_order() Postgres function.
 * The database re-reads prices, checks and decrements stock under row locks,
 * applies the discount and writes the order in ONE transaction, so totals from
 * the browser are never trusted and the last unit can only be sold once.
 */
export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  if (input.items.length === 0) return { ok: false, reason: "empty" };
  try {
    const result = await repositories.orders.place({
      lines: input.items.map((i) => ({ productId: i.productId, size: i.size, quantity: i.quantity })),
      discountCode: input.discountCode,
      locale: input.locale,
      customer: {
        fullName: input.customer.fullName.trim(),
        phone: normalizeMoroccanPhone(input.customer.phone),
        email: input.customer.email.trim().toLowerCase(),
        city: input.customer.city.trim(),
        address: input.customer.address.trim(),
        notes: input.customer.notes.trim(),
      },
    });
    if (!result.ok) return { ok: false, reason: "stock", issues: result.issues };
    return { ok: true, orderId: result.orderId, accessToken: result.accessToken };
  } catch (err) {
    if (err instanceof RepositoryError && (err.code === "invalid" || err.code === "network")) {
      return { ok: false, reason: err.code };
    }
    return { ok: false, reason: "unknown" };
  }
}
