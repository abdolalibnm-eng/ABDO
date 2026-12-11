"use client";

import { create } from "zustand";
import { repositories } from "@/lib/repositories";
import type { Order, OrderStatus } from "@/types";
import { useProductStore, type LoadStatus } from "./productStore";

/**
 * Allowed transitions (mirrors admin_update_order_status in supabase/schema.sql,
 * which is the real enforcement): pending -> confirmed -> shipped -> delivered,
 * and cancelled from any non-final status.
 */
export const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

interface OrderState {
  /** Admin dashboard data: every order (RLS returns only a customer's own to non-admins). */
  orders: Order[];
  status: LoadStatus;
  load: (force?: boolean) => Promise<void>;
  /** Caches an order fetched on its own (receipt page). */
  add: (order: Order) => void;
  updateStatus: (id: string, status: OrderStatus) => Promise<Order>;
  reset: () => void;
}

export const useOrderStore = create<OrderState>()((set, get) => {
  const replace = (updated: Order) =>
    set((state) => ({ orders: state.orders.map((o) => (o.id === updated.id ? updated : o)) }));

  return {
    orders: [],
    status: "idle",

    load: async (force = false) => {
      if (!force && (get().status === "loading" || get().status === "ready")) return;
      if (get().status !== "ready") set({ status: "loading" });
      try {
        set({ orders: await repositories.orders.list(), status: "ready" });
      } catch {
        set({ status: "error" });
      }
    },

    add: (order) => set((state) => ({ orders: [order, ...state.orders.filter((o) => o.id !== order.id)] })),

    updateStatus: async (id, status) => {
      const updated = await repositories.orders.updateStatus(id, status);
      replace(updated);
      if (status === "cancelled") void useProductStore.getState().load(true);
      return updated;
    },

    reset: () => set({ orders: [], status: "idle" }),
  };
});
