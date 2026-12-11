import { getSupabase } from "@/lib/supabase/client";
import type { Order, OrderStatus, StockIssue } from "@/types";
import {
  RepositoryError,
  type OrderRepository,
  type PlaceOrderRequest,
  type PlaceOrderResponse,
} from "../types";
import { check, checkMaybe } from "./errors";
import { ORDER_SELECT, toOrder, type OrderItemRow, type OrderRow } from "./mappers";

interface PlaceOrderRpcResult {
  ok: boolean;
  order_id?: string;
  access_token?: string;
  issues?: Array<{ product_id: string; size: StockIssue["size"]; quantity: number; available: number; reason: StockIssue["reason"] }>;
}

export class SupabaseOrderRepository implements OrderRepository {
  async place({ lines, customer, discountCode, locale }: PlaceOrderRequest): Promise<PlaceOrderResponse> {
    const result = check(
      await getSupabase().rpc("place_order", {
        p_items: lines.map((l) => ({ product_id: l.productId, size: l.size, quantity: l.quantity })),
        p_customer: {
          full_name: customer.fullName,
          phone: customer.phone,
          email: customer.email,
          city: customer.city,
          address: customer.address,
          notes: customer.notes,
        },
        p_discount_code: discountCode ?? undefined,
        p_locale: locale,
      }),
    ) as unknown as PlaceOrderRpcResult;

    if (result.ok && result.order_id && result.access_token) {
      return { ok: true, orderId: result.order_id, accessToken: result.access_token };
    }
    return {
      ok: false,
      issues: (result.issues ?? []).map((i) => ({
        productId: i.product_id,
        size: i.size,
        quantity: i.quantity,
        available: i.available,
        reason: i.reason,
      })),
    };
  }

  async list(): Promise<Order[]> {
    const rows = check(
      await getSupabase().from("orders").select(ORDER_SELECT).order("created_at", { ascending: false }),
    );
    return rows.map(toOrder);
  }

  async listByUser(userId: string): Promise<Order[]> {
    const rows = check(
      await getSupabase()
        .from("orders")
        .select(ORDER_SELECT)
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
    );
    return rows.map(toOrder);
  }

  async getById(id: string): Promise<Order | null> {
    const row = checkMaybe(await getSupabase().from("orders").select(ORDER_SELECT).eq("id", id).maybeSingle());
    return row ? toOrder(row) : null;
  }

  async getGuestOrder(id: string, token: string): Promise<Order | null> {
    if (!/^[0-9a-f-]{36}$/i.test(token)) return null;
    const data = checkMaybe(await getSupabase().rpc("get_guest_order", { p_order_id: id, p_token: token }));
    if (!data) return null;
    const row = data as unknown as OrderRow & { items: OrderItemRow[] };
    return { ...toOrder({ ...row, access_token: token, order_items: row.items }), accessToken: token };
  }

  private async withItems(row: OrderRow | null): Promise<Order> {
    if (!row) throw new RepositoryError("not-found");
    const full = await this.getById(row.id);
    if (!full) throw new RepositoryError("not-found");
    return full;
  }

  async updateStatus(id: string, status: OrderStatus): Promise<Order> {
    const row = check(await getSupabase().rpc("admin_update_order_status", { p_order_id: id, p_status: status }));
    return this.withItems(row);
  }

  async cancelOwn(id: string): Promise<Order> {
    const row = check(await getSupabase().rpc("cancel_my_order", { p_order_id: id }));
    return this.withItems(row);
  }

  async claimGuestOrders(): Promise<number> {
    return check(await getSupabase().rpc("claim_guest_orders"));
  }
}
