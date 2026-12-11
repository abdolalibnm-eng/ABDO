"use client";

import { create } from "zustand";
import { repositories } from "@/lib/repositories";
import type { Order, OrderStatus } from "@/types";
import { useProductStore, type LoadStatus } from "./productStore";

/** Allowed transitions: pending -> confirmed -> delivered; pending/confirmed -> cancelled. */
export const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

interface OrderState {
  orders: Order[];
  status: LoadStatus;
  load: (force?: boolean) => Promise<void>;
  /** Adds a freshly created order (created by the checkout service). */
  add: (order: Order) => void;
  /** Changes status; cancelling returns the items to stock. */
  updateStatus: (id: string, status: OrderStatus) => Promise<Order>;
}

export const useOrderStore = create<OrderState>()((set, get) => ({
  orders: [],
  status: "idle",

  load: async (force = false) => {
    if (!force && (get().status === "loading" || get().status === "ready")) return;
    if (get().status !== "ready") set({ status: "loading" });
    try {
      const orders = await repositories.orders.list();
      set({ orders, status: "ready" });
    } catch {
      set({ status: "error" });
    }
  },

  add: (order) =>
    set((state) => ({ orders: [order, ...state.orders.filter((o) => o.id !== order.id)] })),

  updateStatus: async (id, status) => {
    const current = get().orders.find((o) => o.id === id) ?? (await repositories.orders.getById(id));
    if (!current) throw new Error("order-not-found");
    if (!STATUS_TRANSITIONS[current.status].includes(status)) {
      throw new Error(`invalid-transition:${current.status}->${status}`);
    }
    if (status === "cancelled") {
      await repositories.products.releaseStock(
        current.items.map((i) => ({ productId: i.productId, size: i.size, quantity: i.quantity })),
      );
      await useProductStore.getState().load(true);
    }
    const updated = await repositories.orders.updateStatus(id, status);
    set((state) => ({ orders: state.orders.map((o) => (o.id === id ? updated : o)) }));
    return updated;
  },
}));
