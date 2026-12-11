"use client";

import { ADMIN_BASE } from "@/lib/admin/routes";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { AlertTriangle, ArrowRight, TrendingUp } from "lucide-react";
import { OrderStatusBadge } from "@/components/order/OrderStatusBadge";
import { ProductImage } from "@/components/product/ProductImage";
import { Skeleton } from "@/components/ui/Skeleton";
import { STORE_CONFIG } from "@/lib/config";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useOrderStore } from "@/lib/store/orderStore";
import { useProductStore } from "@/lib/store/productStore";
import { bestSellers, computeStats, lowStockAlerts, revenueSeries } from "@/lib/utils/analytics";
import { formatDate, formatPrice } from "@/lib/utils/format";
import { ORDER_STATUSES } from "@/types";
import { AdminPageHeader } from "./AdminPageHeader";

const RevenueChart = dynamic(() => import("./RevenueChart"), {
  ssr: false,
  loading: () => <Skeleton className="h-64 w-full" />,
});

function Card({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`border border-line bg-surface p-5 sm:p-6 ${className ?? ""}`}>
      <h2 className="mb-5 text-2xs uppercase tracking-label text-muted">{title}</h2>
      {children}
    </section>
  );
}

export function Overview() {
  const { t, l, locale } = useTranslation();
  const orders = useOrderStore((s) => s.orders);
  const products = useProductStore((s) => s.products);
  const ordersReady = useOrderStore((s) => s.status === "ready");
  const productsReady = useProductStore((s) => s.status === "ready");
  const ready = ordersReady && productsReady;

  const stats = useMemo(() => computeStats(orders), [orders]);
  const top = useMemo(() => bestSellers(orders, 5), [orders]);
  const low = useMemo(() => lowStockAlerts(products, STORE_CONFIG.adminLowStockThreshold), [products]);
  const series = useMemo(() => revenueSeries(orders, 30), [orders]);
  const recent = useMemo(() => [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5), [orders]);

  if (!ready) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  return (
    <>
      <AdminPageHeader title={t("admin.overview")} />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-3 border border-line bg-surface p-5 sm:p-6">
          <p className="text-2xs uppercase tracking-label text-muted">{t("admin.stats.revenue")}</p>
          <p className="text-3xl font-semibold tabular-nums tracking-tight text-fg">{formatPrice(stats.revenue, locale)}</p>
          <p className="text-xs text-muted">{t("admin.stats.revenueHint")}</p>
        </div>
        <div className="flex flex-col gap-3 border border-line bg-surface p-5 sm:p-6">
          <p className="text-2xs uppercase tracking-label text-muted">{t("admin.stats.orders")}</p>
          <p className="text-3xl font-semibold tabular-nums tracking-tight text-fg">{stats.totalOrders}</p>
          <p className="text-xs text-muted">
            {t("admin.stats.pending")}: {stats.byStatus.pending}
          </p>
        </div>
        <div className="flex flex-col gap-3 border border-line bg-surface p-5 sm:p-6">
          <p className="text-2xs uppercase tracking-label text-muted">{t("admin.stats.avgOrder")}</p>
          <p className="text-3xl font-semibold tabular-nums tracking-tight text-fg">
            {formatPrice(stats.averageOrderValue, locale)}
          </p>
          <p className="text-xs text-muted">{t("admin.stats.revenueHint")}</p>
        </div>
      </div>

      <Card title={t("admin.stats.ordersByStatus")}>
        <ul className="grid grid-cols-2 gap-px bg-line sm:grid-cols-5">
          {ORDER_STATUSES.map((status) => (
            <li key={status} className="bg-surface">
              <Link
                href={`${ADMIN_BASE}/orders?status=${status}`}
                className="flex flex-col gap-3 p-4 transition-colors hover:bg-elevated"
              >
                <OrderStatusBadge status={status} />
                <span className="text-2xl font-semibold tabular-nums text-fg">{stats.byStatus[status]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <Card title={t("admin.stats.revenue30")}>
        <RevenueChart data={series} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t("admin.stats.bestSellers")}>
          {top.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-muted">
              <TrendingUp className="h-4 w-4" strokeWidth={1.5} aria-hidden />
              {t("admin.stats.noSales")}
            </p>
          ) : (
            <ol className="flex flex-col divide-y divide-line">
              {top.map((item, i) => (
                <li key={item.productId} className="flex items-center gap-4 py-3">
                  <span className="w-4 text-xs tabular-nums text-muted">{i + 1}</span>
                  <div className="relative aspect-product w-10 shrink-0 overflow-hidden bg-elevated">
                    <ProductImage src={item.image} alt="" sizes="40px" />
                  </div>
                  <span className="flex-1 text-sm text-fg">{l(item.name)}</span>
                  <span className="text-xs tabular-nums text-muted">
                    {t("admin.stats.unitsSold", { count: item.quantity })}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card title={t("admin.stats.lowStock")}>
          {low.length === 0 ? (
            <p className="text-sm text-muted">{t("admin.stats.noLowStock")}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {low.map(({ product, sizes }) => (
                <li key={product.id} className="flex items-start gap-3 py-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" strokeWidth={1.5} aria-hidden />
                  <div className="flex flex-1 flex-col gap-1">
                    <Link href={`${ADMIN_BASE}/products?edit=${product.id}`} className="link-underline self-start text-sm text-fg">
                      {l(product.name)}
                    </Link>
                    <span className="text-xs text-muted">
                      {sizes.map((s) => t("admin.stats.lowStockItem", { size: s.size, count: s.count })).join(" · ")}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title={t("admin.stats.recentOrders")}>
        <ul className="flex flex-col divide-y divide-line">
          {recent.map((order) => (
            <li key={order.id}>
              <Link
                href={`${ADMIN_BASE}/orders?id=${order.id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 transition-colors hover:text-fg"
              >
                <span className="w-36 text-sm font-medium tabular-nums text-fg" dir="ltr">
                  {order.id}
                </span>
                <span className="flex-1 text-sm text-muted">{order.customer.fullName}</span>
                <span className="text-xs text-muted">{formatDate(order.createdAt, locale)}</span>
                <OrderStatusBadge status={order.status} />
                <span className="w-24 text-end text-sm tabular-nums text-fg">{formatPrice(order.total, locale)}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href={`${ADMIN_BASE}/orders`} className="mt-4 inline-flex h-11 items-center gap-2 text-2xs uppercase tracking-label text-fg">
          <span className="link-underline">{t("common.viewAll")}</span>
          <ArrowRight className="rtl-flip h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
        </Link>
      </Card>
    </>
  );
}
