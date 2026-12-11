import { repositories, RepositoryError } from "@/lib/repositories";
import { evaluateDiscount } from "@/lib/utils/discount";
import { generateOrderId } from "@/lib/utils/id";
import { normalizeMoroccanPhone } from "@/lib/utils/phone";
import type { CartItem, Customer, Locale, Order, OrderItem, StockIssue } from "@/types";

export interface PlaceOrderInput {
  items: CartItem[];
  customer: Customer;
  discountCode: string | null;
  locale: Locale;
}

export type PlaceOrderResult =
  | { ok: true; order: Order }
  | { ok: false; reason: "empty" }
  | { ok: false; reason: "stock"; issues: StockIssue[] }
  | { ok: false; reason: "storage" | "unknown" };

/**
 * Places a cash-on-delivery order:
 *   1. re-reads the catalog and re-validates stock (items may have sold out meanwhile),
 *   2. reserves stock atomically,
 *   3. applies the discount server-of-truth side (never trusts cart totals),
 *   4. persists the order and bumps the discount usage.
 * With Supabase, steps 2-4 belong in one Postgres function for true atomicity.
 */
export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  if (input.items.length === 0) return { ok: false, reason: "empty" };

  try {
    const catalog = await repositories.products.list();

    const lines = input.items.map((i) => ({ productId: i.productId, size: i.size, quantity: i.quantity }));
    const reservation = await repositories.products.reserveStock(lines);
    if (!reservation.ok) return { ok: false, reason: "stock", issues: reservation.issues };

    const items: OrderItem[] = input.items.flatMap((item) => {
      const product = catalog.find((p) => p.id === item.productId);
      if (!product) return [];
      return [
        {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          image: product.images[0] ?? "",
          size: item.size,
          price: product.price,
          quantity: item.quantity,
        },
      ];
    });

    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const code = input.discountCode ? await repositories.discounts.getByCode(input.discountCode) : null;
    const evaluation = evaluateDiscount(code, subtotal);
    const discount = evaluation.ok ? evaluation.amount : 0;

    let id = generateOrderId();
    while (await repositories.orders.getById(id)) id = generateOrderId();

    const now = new Date().toISOString();
    const order: Order = {
      id,
      items,
      subtotal,
      discount,
      total: subtotal - discount,
      discountCode: evaluation.ok ? evaluation.code.code : undefined,
      customer: {
        ...input.customer,
        phone: normalizeMoroccanPhone(input.customer.phone),
        fullName: input.customer.fullName.trim(),
        address: input.customer.address.trim(),
        notes: input.customer.notes.trim(),
      },
      status: "pending",
      locale: input.locale,
      paymentMethod: "cod",
      createdAt: now,
      updatedAt: now,
    };

    try {
      await repositories.orders.create(order);
    } catch (err) {
      // Roll back the reservation so stock is not lost.
      await repositories.products.releaseStock(lines);
      throw err;
    }
    if (evaluation.ok) await repositories.discounts.incrementUsage(evaluation.code.code);

    return { ok: true, order };
  } catch (err) {
    if (err instanceof RepositoryError && err.code === "quota") return { ok: false, reason: "storage" };
    return { ok: false, reason: "unknown" };
  }
}
