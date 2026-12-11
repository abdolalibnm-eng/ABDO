"use client";

import { ADMIN_BASE } from "@/lib/admin/routes";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Ban, Check, MessageCircle, Phone, Send, Truck } from "lucide-react";
import { OrderStatusBadge } from "@/components/order/OrderStatusBadge";
import { ProductImage } from "@/components/product/ProductImage";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Drawer } from "@/components/ui/Drawer";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { STATUS_TRANSITIONS, useOrderStore } from "@/lib/store/orderStore";
import { toast } from "@/lib/store/toastStore";
import { formatDate, formatPhone, formatPrice } from "@/lib/utils/format";
import { buildCustomerWhatsAppLink } from "@/lib/utils/whatsapp";
import type { Order, OrderStatus } from "@/types";

interface OrderDetailProps {
  order: Order | null;
  onClose: () => void;
}

export function OrderDetail({ order: selected, onClose }: OrderDetailProps) {
  const { t, locale } = useTranslation();
  // Keep showing the last order while the drawer animates closed.
  const [order, setOrder] = useState<Order | null>(selected);
  useEffect(() => {
    if (selected) setOrder(selected);
  }, [selected]);
  const updateStatus = useOrderStore((s) => s.updateStatus);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);

  const change = async (status: OrderStatus) => {
    if (!order) return;
    setBusy(true);
    try {
      const updated = await updateStatus(order.id, status);
      toast(t("admin.ordersPage.statusUpdated", { id: updated.id, status: t(`status.${status}`) }), {
        variant: "success",
      });
    } catch {
      toast(t("checkout.genericError"), { variant: "error" });
    } finally {
      setBusy(false);
      setConfirmCancel(false);
    }
  };

  const transitions = order ? STATUS_TRANSITIONS[order.status] : [];

  return (
    <>
      <Drawer
        open={selected !== null}
        onClose={onClose}
        title={order ? t("admin.ordersPage.detail", { id: order.id }) : ""}
        closeLabel={t("common.close")}
        className="max-w-lg"
        footer={
          order ? (
            <div className="flex flex-col gap-3 p-4">
              {transitions.length === 0 ? (
                <p className="text-center text-xs text-muted">
                  {t("admin.ordersPage.finalStatus", { status: t(`status.${order.status}`) })}
                </p>
              ) : (
                <div className="flex gap-2">
                  {transitions.includes("confirmed") && (
                    <Button className="flex-1" disabled={busy} onClick={() => void change("confirmed")}>
                      <Check className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                      {t("admin.ordersPage.markConfirmed")}
                    </Button>
                  )}
                  {transitions.includes("shipped") && (
                    <Button className="flex-1" disabled={busy} onClick={() => void change("shipped")}>
                      <Send className="rtl-flip h-4 w-4" strokeWidth={1.5} aria-hidden />
                      {t("admin.ordersPage.markShipped")}
                    </Button>
                  )}
                  {transitions.includes("delivered") && (
                    <Button className="flex-1" disabled={busy} onClick={() => void change("delivered")}>
                      <Truck className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                      {t("admin.ordersPage.markDelivered")}
                    </Button>
                  )}
                  {transitions.includes("cancelled") && (
                    <Button variant="danger" disabled={busy} onClick={() => setConfirmCancel(true)}>
                      <Ban className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                      {t("admin.ordersPage.cancelOrder")}
                    </Button>
                  )}
                </div>
              )}
            </div>
          ) : undefined
        }
      >
        {order && (
          <div className="flex flex-col gap-8 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <OrderStatusBadge status={order.status} />
              <span className="text-xs text-muted">{formatDate(order.createdAt, locale, true)}</span>
            </div>

            <section className="flex flex-col gap-3">
              <h3 className="text-2xs uppercase tracking-label text-muted">{t("admin.ordersPage.customer")}</h3>
              <address className="flex flex-col gap-1 text-sm not-italic leading-relaxed text-fg">
                <span className="font-medium">{order.customer.fullName}</span>
                <span dir="ltr" className="tabular-nums rtl:text-right">
                  {formatPhone(order.customer.phone)}
                </span>
                {order.customer.email && (
                  <span dir="ltr" className="break-all rtl:text-right">
                    {order.customer.email}
                  </span>
                )}
                <span>{order.customer.address}</span>
                <span>{order.customer.city}</span>
                <span className="pt-1 text-xs text-muted">
                  {order.userId ? (
                    <Link href={`${ADMIN_BASE}/customers?id=${order.userId}`} className="link-underline">
                      {t("admin.ordersPage.account")}
                    </Link>
                  ) : (
                    t("admin.ordersPage.guest")
                  )}
                </span>
              </address>
              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={buildCustomerWhatsAppLink(order)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses("secondary", "sm")}
                >
                  <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                  {t("admin.ordersPage.contactWhatsApp")}
                </a>
                <a href={`tel:${order.customer.phone}`} className={buttonClasses("ghost", "sm")}>
                  <Phone className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                  {t("admin.ordersPage.callCustomer")}
                </a>
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <h3 className="text-2xs uppercase tracking-label text-muted">{t("admin.ordersPage.items")}</h3>
              <ul className="divide-y divide-line border-y border-line">
                {order.items.map((item) => (
                  <li key={`${item.productId}-${item.size}`} className="flex items-center gap-3 py-3">
                    <div className="relative aspect-product w-10 shrink-0 overflow-hidden bg-elevated">
                      <ProductImage src={item.image} alt="" sizes="40px" />
                    </div>
                    <div className="flex flex-1 flex-col">
                      <span className="text-sm text-fg">{item.name[locale] || item.name.en}</span>
                      <span className="text-xs tabular-nums text-muted">
                        {item.size} × {item.quantity} · {formatPrice(item.price, locale)}
                      </span>
                    </div>
                    <span className="text-sm tabular-nums text-fg">{formatPrice(item.price * item.quantity, locale)}</span>
                  </li>
                ))}
              </ul>
              <dl className="flex flex-col gap-1.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted">{t("admin.ordersPage.subtotal")}</dt>
                  <dd className="tabular-nums">{formatPrice(order.subtotal, locale)}</dd>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-muted">
                      {t("admin.ordersPage.discount")}
                      {order.discountCode && ` · ${t("admin.ordersPage.discountCode", { code: order.discountCode })}`}
                    </dt>
                    <dd className="tabular-nums">-{formatPrice(order.discount, locale)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-muted">{t("cart.shipping")}</dt>
                  <dd className="tabular-nums">
                    {order.deliveryFee > 0 ? formatPrice(order.deliveryFee, locale) : t("cart.shippingFree")}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-line pt-2 font-medium">
                  <dt>{t("admin.ordersPage.total")}</dt>
                  <dd className="tabular-nums">{formatPrice(order.total, locale)}</dd>
                </div>
              </dl>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="text-2xs uppercase tracking-label text-muted">{t("admin.ordersPage.notes")}</h3>
              <p className="text-sm text-fg">{order.customer.notes || <span className="text-muted">{t("admin.ordersPage.noNotes")}</span>}</p>
            </section>

            <dl className="grid grid-cols-2 gap-4 border-t border-line pt-6 text-xs">
              <div className="flex flex-col gap-1">
                <dt className="uppercase tracking-label text-muted">{t("admin.ordersPage.language")}</dt>
                <dd className="text-fg">{order.locale === "ar" ? "العربية" : "English"}</dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="uppercase tracking-label text-muted">{t("admin.ordersPage.updated")}</dt>
                <dd className="text-fg">{formatDate(order.updatedAt, locale, true)}</dd>
              </div>
            </dl>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={confirmCancel}
        title={t("admin.ordersPage.cancelTitle")}
        body={t("admin.ordersPage.cancelBody")}
        confirmLabel={t("admin.ordersPage.cancelOrder")}
        cancelLabel={t("admin.ordersPage.keep")}
        closeLabel={t("common.close")}
        destructive
        busy={busy}
        onConfirm={() => void change("cancelled")}
        onCancel={() => setConfirmCancel(false)}
      />
    </>
  );
}
