"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { selectIsAdmin, useAuthStore } from "@/lib/store/authStore";
import { useCustomerStore } from "@/lib/store/customerStore";
import { useDiscountStore } from "@/lib/store/discountStore";
import { useOrderStore } from "@/lib/store/orderStore";
import { useProductStore } from "@/lib/store/productStore";
import { useStoreSettingsStore } from "@/lib/store/storeSettingsStore";

/**
 * The server already let this request through (middleware + layout check).
 * This client gate waits for the browser session, loads the admin data, and
 * leaves the panel for the storefront if the session ends (logout, expiry).
 * Every admin read and write is enforced by RLS and the admin RPCs.
 */
export function AdminGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const status = useAuthStore((s) => s.status);
  const profileStatus = useAuthStore((s) => s.profileStatus);
  const isAdmin = useAuthStore(selectIsAdmin);
  const ready = status === "signedIn" && profileStatus === "ready";

  useEffect(() => {
    if (!isAdmin) return;
    void useProductStore.getState().load(true);
    void useOrderStore.getState().load();
    void useDiscountStore.getState().load();
    void useCustomerStore.getState().load();
    void useStoreSettingsStore.getState().load();
  }, [isAdmin]);

  useEffect(() => {
    if (status === "guest" || (ready && !isAdmin)) router.replace("/");
  }, [status, ready, isAdmin, router]);

  if (!ready || !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center" aria-busy="true">
        <Skeleton className="h-64 w-80" />
      </div>
    );
  }
  return <>{children}</>;
}
