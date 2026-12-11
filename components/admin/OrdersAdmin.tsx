"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Download, Inbox, Search } from "lucide-react";
import { OrderStatusBadge } from "@/components/order/OrderStatusBadge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useOrderStore } from "@/lib/store/orderStore";
import { toast } from "@/lib/store/toastStore";
import { ordersToCsv } from "@/lib/utils/csv";
import { downloadFile } from "@/lib/utils/download";
import { formatDate, formatPrice } from "@/lib/utils/format";
import { normalizeSearch } from "@/lib/utils/search";
import { cn } from "@/lib/utils/cn";
import { ORDER_STATUSES, type OrderStatus } from "@/types";
import { AdminPageHeader } from "./AdminPageHeader";
import { OrderDetail } from "./OrderDetail";

export function OrdersAdmin() {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const orders = useOrderStore((s) => s.orders);
  const ready = useOrderStore((s) => s.status === "ready");
  const [query, setQuery] = useState("");

  const statusParam = params.get("status");
  const statusFilter: OrderStatus | null = ORDER_STATUSES.includes(statusParam as OrderStatus)
    ? (statusParam as OrderStatus)
    : null;
  const selectedId = params.get("id");
  const selected = selectedId ? (orders.find((o) => o.id === selectedId) ?? null) : null;

  const setParam = (key: string, value: string | null) => {
    const sp = new URLSearchParams(params.toString());
    if (value) sp.set(key, value);
    else sp.delete(key);
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const filtered = useMemo(() => {
    const q = normalizeSearch(query);
    const digits = query.replace(/\D/g, "");
    return [...orders]
      .filter((o) => !statusFilter || o.status === statusFilter)
      .filter((o) => {
        if (!q) return true;
        if (normalizeSearch(o.id).includes(q) || normalizeSearch(o.customer.fullName).includes(q)) return true;
        // Phone search ignores formatting and the 0 / +212 prefix.
        if (digits.length >= 3) {
          const phoneDigits = o.customer.phone.replace(/\D/g, "");
          const local = digits.startsWith("0") ? digits.slice(1) : digits;
          return phoneDigits.includes(local);
        }
        return false;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [orders, query, statusFilter]);

  const counts = useMemo(() => {
    const c: Record<OrderStatus, number> = { pending: 0, confirmed: 0, shipped: 0, delivered: 0, cancelled: 0 };
    for (const o of orders) c[o.status] += 1;
    return c;
  }, [orders]);

  const exportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(`zaza-orders-${stamp}.csv`, ordersToCsv(filtered), "text/csv;charset=utf-8");
    toast(t("admin.ordersPage.exported"), { variant: "success" });
  };

  const tabs: Array<{ value: OrderStatus | null; label: string; count: number }> = [
    { value: null, label: t("admin.ordersPage.all"), count: orders.length },
    ...ORDER_STATUSES.map((s) => ({ value: s, label: t(`status.${s}`), count: counts[s] })),
  ];

  return (
    <>
      <AdminPageHeader
        title={t("admin.ordersPage.title")}
        meta={ready ? t("admin.ordersPage.count", { count: filtered.length }) : undefined}
        actions={
          <Button variant="secondary" onClick={exportCsv} disabled={filtered.length === 0}>
            <Download className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            {t("admin.ordersPage.exportCsv")}
          </Button>
        }
      />

      <div className="flex flex-col gap-4">
        <div role="tablist" aria-label={t("admin.ordersPage.status")} className="no-scrollbar flex gap-1 overflow-x-auto border-b border-line">
          {tabs.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.label}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setParam("status", tab.value)}
                className={cn(
                  "-mb-px flex h-11 items-center gap-2 whitespace-nowrap border-b px-3 text-2xs uppercase tracking-label transition-colors",
                  active ? "border-fg text-fg" : "border-transparent text-muted hover:text-fg",
                )}
              >
                {tab.label}
                <span className="tabular-nums text-muted">{tab.count}</span>
              </button>
            );
          })}
        </div>
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" strokeWidth={1.5} aria-hidden />
          <Input
            type="search"
            aria-label={t("admin.ordersPage.search")}
            placeholder={t("admin.ordersPage.search")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="ps-11"
          />
        </div>
      </div>

      {!ready ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Inbox}
          message={orders.length === 0 ? t("admin.ordersPage.noOrders") : t("admin.ordersPage.empty")}
          action={
            orders.length > 0 ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setQuery("");
                  setParam("status", null);
                }}
              >
                {t("admin.ordersPage.emptyCta")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-x-auto border-y border-line">
          <table className="w-full min-w-[44rem] text-sm">
            <thead>
              <tr className="border-b border-line text-2xs uppercase tracking-label text-muted">
                <th scope="col" className="h-11 px-3 text-start font-normal">{t("admin.ordersPage.order")}</th>
                <th scope="col" className="h-11 px-3 text-start font-normal">{t("admin.ordersPage.date")}</th>
                <th scope="col" className="h-11 px-3 text-start font-normal">{t("admin.ordersPage.customer")}</th>
                <th scope="col" className="h-11 px-3 text-start font-normal">{t("admin.ordersPage.city")}</th>
                <th scope="col" className="h-11 px-3 text-start font-normal">{t("admin.ordersPage.status")}</th>
                <th scope="col" className="h-11 px-3 text-end font-normal">{t("admin.ordersPage.total")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((order) => (
                <tr key={order.id} className="transition-colors hover:bg-surface">
                  <td className="h-14 px-3">
                    <button
                      type="button"
                      onClick={() => setParam("id", order.id)}
                      aria-label={t("admin.ordersPage.view", { id: order.id })}
                      className="link-underline font-medium tabular-nums text-fg"
                      dir="ltr"
                    >
                      {order.id}
                    </button>
                  </td>
                  <td className="h-14 px-3 text-muted">{formatDate(order.createdAt, locale)}</td>
                  <td className="h-14 px-3 text-fg">{order.customer.fullName}</td>
                  <td className="h-14 px-3 text-muted">{order.customer.city}</td>
                  <td className="h-14 px-3">
                    <OrderStatusBadge status={order.status} />
                  </td>
                  <td className="h-14 px-3 text-end tabular-nums text-fg">{formatPrice(order.total, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <OrderDetail order={selected} onClose={() => setParam("id", null)} />
    </>
  );
}
