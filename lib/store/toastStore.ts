"use client";

import { create } from "zustand";

export type ToastVariant = "default" | "success" | "error";

export interface Toast {
  id: number;
  message: string;
  variant: ToastVariant;
  action?: { label: string; onClick: () => void };
}

interface ToastState {
  toasts: Toast[];
  show: (message: string, options?: { variant?: ToastVariant; action?: Toast["action"]; duration?: number }) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;

export const useToastStore = create<ToastState>()((set, get) => ({
  toasts: [],
  show: (message, options = {}) => {
    const id = nextId++;
    const toast: Toast = { id, message, variant: options.variant ?? "default", action: options.action };
    // Keep at most 3 visible.
    set((state) => ({ toasts: [...state.toasts, toast].slice(-3) }));
    window.setTimeout(() => get().dismiss(id), options.duration ?? 3500);
  },
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));

/** Convenience for non-React code paths. */
export const toast = (message: string, options?: Parameters<ToastState["show"]>[1]) =>
  useToastStore.getState().show(message, options);
