"use client";

import { create } from "zustand";
import { repositories } from "@/lib/repositories";
import type { CustomerSummary } from "@/types";
import type { LoadStatus } from "./productStore";

/** Admin Customers page data. */
interface CustomerState {
  customers: CustomerSummary[];
  status: LoadStatus;
  load: (force?: boolean) => Promise<void>;
  reset: () => void;
}

export const useCustomerStore = create<CustomerState>()((set, get) => ({
  customers: [],
  status: "idle",
  load: async (force = false) => {
    if (!force && (get().status === "loading" || get().status === "ready")) return;
    if (get().status !== "ready") set({ status: "loading" });
    try {
      set({ customers: await repositories.customers.listCustomers(), status: "ready" });
    } catch {
      set({ status: "error" });
    }
  },
  reset: () => set({ customers: [], status: "idle" }),
}));
