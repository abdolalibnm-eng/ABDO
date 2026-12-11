"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Package, RotateCcw } from "lucide-react";
import { OrderStatusBadge } from "@/components/order/OrderStatusBadge";
import { ProductImage } from "@/components/product/ProductImage";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useReorder } from "@/lib/hooks/useReorder";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { repositories } from "@/lib/repositories";
import { useAuthStore } from "@/lib/store/authStore";
import { useProductStore } from "@/lib/store/productStore";
import { toast } from "@/lib/store/toastStore";
import { formatDate, formatPrice } from "@/lib/utils/format";
import type { Order } from "@/types";

export function OrdersTab() {
  const { t, locale } = useTranslation();
  const userId = useAuthStore((s) => s.user?.id);
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const productsReady = useProductStore((s) => s.status === "ready");
  const reorder = useReorder();
  const [cancelling, setCancelling] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    repositories.orders
      .listByUser(userId)
      .then((list) => {
        if (!active) return;
        setOrders(list);
        setStatus("ready");
      })
      .catch(() => active && setStatus("error"));
    return () => {
      active = false;
    };
  }, [userId]);

  const onReorder = (order: Order) => {
    const added = reorder(order);
    toast(added > 0 ? t("account.orders.reordered", { count: added }) : t("account.orders.reorderNone"), {
      variant: added > 0 ? "success" : "error",
    });
  };

  const confirmCancel = async () => {
    if (!cancelling) return;
    setBusy(true);
    try {
      const updated = await repositories.orders.cancelOwn(cancelling.id);
      setOrders((list) => list.map((o) => (o.id === updated.id ? updated : o)));
      void useProductStore.getState().load(true);
      toast(t("account.orders.cancelled"), { variant: "success" });
    } catch {
      toast(t("auth.errors.generic"), { variant: "error" });
    } finally {
      setBusy(false);
      setCancelling(null);
    }
  };

  if (status === "error") {
    return (
      <p role="alert" className="text-sm text-danger">
        {t("auth.errors.network")}
      </p>
    );
  }

  if (status !== "ready") {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-36 w-full" />
        ))}
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={Package}
        message={t("account.orders.empty")}
        action={
          <Link href="/shop" className={buttonClasses("primary")}>
            {t("account.orders.emptyCta")}
          </Link>
        }
      />
    );
  }

  return (
    <>
      <ul className="flex flex-col gap-4">
        {orders.map((order) => {
          const units = order.items.reduce((s, i) => s + i.quantity, 0);
          return (
            <li key={order.id} className="flex flex-col gap-4 border border-line p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-medium tabular-nums text-fg" dir="ltr">
                    {order.id}
                  </span>
                  <span className="text-xs text-muted">
                    {formatDate(order.createdAt, locale)} · {t("account.orders.itemsCount", { count: units })}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <OrderStatusBadge status={order.status} />
                  <span className="text-sm tabular-nums text-fg">{formatPrice(order.total, locale)}</span>
                </div>
              </div>

              <ul className="flex gap-2" aria-hidden>
                {order.items.slice(0, 5).map((item) => (
                  <li key={`${item.productId}-${item.size}`} className="relative aspect-product w-12 overflow-hidden bg-elevated">
                    <ProductImage src={item.image} alt="" sizes="48px" />
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                <Link href={`/order/${order.id}`} className={buttonClasses("secondary", "sm")}>
                  {t("account.orders.view")}
                </Link>
                <Button variant="ghost" size="sm" onClick={() => onReorder(order)} disabled={!productsReady}>
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                  {t("account.orders.reorder")}
                </Button>
                {order.status === "pending" && (
                  <Button variant="ghost" size="sm" className="ms-auto text-danger" onClick={() => setCancelling(order)}>
                    {t("account.orders.cancel")}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <ConfirmDialog
        open={cancelling !== null}
        title={t("account.orders.cancelTitle")}
        body={t("account.orders.cancelBody", { id: cancelling?.id ?? "" })}
        confirmLabel={t("account.orders.cancel")}
        cancelLabel={t("account.orders.keep")}
        closeLabel={t("common.close")}
        onConfirm={() => void confirmCancel()}
        onCancel={() => setCancelling(null)}
        destructive
        busy={busy}
      />
    </>
  );
}
