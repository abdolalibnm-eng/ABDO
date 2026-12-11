"use client";

import { create } from "zustand";
import { repositories } from "@/lib/repositories";
import type { Address, AddressInput } from "@/types";
import { useAuthStore } from "./authStore";
import type { LoadStatus } from "./productStore";

interface AddressState {
  addresses: Address[];
  status: LoadStatus;
  load: (force?: boolean) => Promise<void>;
  save: (address: AddressInput) => Promise<Address>;
  remove: (id: string) => Promise<void>;
  setDefault: (id: string) => Promise<void>;
  reset: () => void;
}

const requireUser = () => {
  const user = useAuthStore.getState().user;
  if (!user) throw new Error("not-signed-in");
  return user;
};

export const useAddressStore = create<AddressState>()((set, get) => ({
  addresses: [],
  status: "idle",

  load: async (force = false) => {
    const user = useAuthStore.getState().user;
    if (!user) return set({ addresses: [], status: "idle" });
    if (!force && (get().status === "loading" || get().status === "ready")) return;
    if (get().status !== "ready") set({ status: "loading" });
    try {
      set({ addresses: await repositories.customers.listAddresses(user.id), status: "ready" });
    } catch {
      set({ status: "error" });
    }
  },

  save: async (address) => {
    const user = requireUser();
    // The first address is always the default.
    const isFirst = get().addresses.length === 0;
    const saved = await repositories.customers.saveAddress(user.id, { ...address, isDefault: address.isDefault || isFirst });
    await get().load(true);
    return saved;
  },

  remove: async (id) => {
    const removed = get().addresses.find((a) => a.id === id);
    await repositories.customers.deleteAddress(id);
    const rest = get().addresses.filter((a) => a.id !== id);
    // Keep a default when the default address was deleted.
    if (removed?.isDefault && rest[0]) await repositories.customers.setDefaultAddress(rest[0].id);
    await get().load(true);
  },

  setDefault: async (id) => {
    await repositories.customers.setDefaultAddress(id);
    set((s) => ({ addresses: s.addresses.map((a) => ({ ...a, isDefault: a.id === id })) }));
  },

  reset: () => set({ addresses: [], status: "idle" }),
}));
