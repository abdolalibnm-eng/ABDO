"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Banknote, CheckCircle2, Copy, MessageCircle, Printer, Receipt } from "lucide-react";
import { ProductImage } from "@/components/product/ProductImage";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton, SkeletonText } from "@/components/ui/Skeleton";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { repositories } from "@/lib/repositories";
import { useAuthStore } from "@/lib/store/authStore";
import { useOrderStore } from "@/lib/store/orderStore";
import { useStoreSettingsStore } from "@/lib/store/storeSettingsStore";
import { toast } from "@/lib/store/toastStore";
import { formatDate, formatPhone, formatPrice } from "@/lib/utils/format";
import { buildStoreWhatsAppLink } from "@/lib/utils/whatsapp";
import type { Order } from "@/types";
import { OrderStatusBadge } from "./OrderStatusBadge";

interface OrderReceiptProps {
  id: string;
  /** Guest access token from the confirmation link. */
  token?: string;
  /** True right after checkout: shows the thank-you header. */
  isNew?: boolean;
}

/**
 * Loads the order with the guest token (get_guest_order RPC) or, for a signed-in
 * owner or an admin, directly (RLS). Nobody else can read it.
 */
export function OrderReceipt({ id, token, isNew }: OrderReceiptProps) {
  const { t, locale } = useTranslation();
  const whatsappNumber = useStoreSettingsStore((s) => s.settings.whatsappNumber);
  const authStatus = useAuthStore((s) => s.status);
  const signedIn = authStatus === "signedIn";
  const cached = useOrderStore((s) => s.orders.find((o) => o.id === id));
  const [fetched, setFetched] = useState<Order | null>(null);
  const [state, setState] = useState<"loading" | "done">("loading");

  useEffect(() => {
    if (authStatus === "loading") return;
    let active = true;
    (async () => {
      let found: Order | null = null;
      try {
        if (token) found = await repositories.orders.getGuestOrder(id, token);
        if (!found && authStatus === "signedIn") found = await repositories.orders.getById(id);
      } catch {
        found = null;
      }
      if (!active) return;
      setFetched(found);
      setState("done");
    })();
    return () => {
      active = false;
    };
  }, [id, token, authStatus]);

  const order = fetched ?? cached;

  if (state === "loading" && !order) {
    return (
      <div className="mx-auto max-w-3xl px-6 pb-24 pt-[calc(theme(spacing.header)+3rem)]" aria-busy="true">
        <Skeleton className="mb-4 h-4 w-40" />
        <Skeleton className="mb-10 h-12 w-3/4" />
        <SkeletonText lines={8} />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="pt-header">
        <EmptyState
          icon={Receipt}
          message={t("order.notFound")}
          className="min-h-[60vh]"
          action={
            <Link href="/shop" className={buttonClasses("primary")}>
              {t("order.notFoundCta")}
            </Link>
          }
        />
      </div>
    );
  }

  // Message language follows the language the customer has selected right now.
  const waLink = buildStoreWhatsAppLink({ ...order, locale }, whatsappNumber);

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(order.id);
      toast(t("order.copied"), { variant: "success" });
    } catch {
      /* Clipboard unavailable (insecure context); the ID stays visible on screen. */
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-6 pb-24 pt-[calc(theme(spacing.header)+3rem)]">
      <div className="mb-10 flex flex-col gap-4">
        {isNew ? (
          <>
            <p className="flex items-center gap-2 text-2xs uppercase tracking-label text-accent">
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
              {t("order.title")}
            </p>
            <h1 className="text-3xl font-semibold uppercase tracking-tight text-fg sm:text-5xl">
              {t("order.thankYou", { name: order.customer.fullName.split(" ")[0] ?? "" })}
            </h1>
            <p className="max-w-lg text-sm leading-relaxed text-muted">{t("order.received")}</p>
          </>
        ) : (
          <>
            <p className="text-2xs uppercase tracking-label text-muted">{t("order.number")}</p>
            <h1 className="text-3xl font-semibold uppercase tracking-tight text-fg sm:text-5xl" dir="ltr">
              <span className="rtl:block rtl:text-right">{order.id}</span>
            </h1>
          </>
        )}
        {token && !signedIn && <p className="print-hidden text-xs text-muted">{t("order.guestLinkHint")}</p>}
      </div>

      {/* WhatsApp CTA */}
      <div className="print-hidden mb-12 flex flex-col gap-3 border border-line bg-surface p-6">
        <a
          href={waLink}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses("primary", "lg", "w-full")}
        >
          <MessageCircle className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          {t("order.sendWhatsApp")}
          <ArrowUpRight className="rtl-flip h-4 w-4" strokeWidth={1.5} aria-hidden />
        </a>
        <p className="text-center text-xs text-muted">{t("order.whatsAppHint")}</p>
      </div>

      <section aria-label={t("order.number")} className="border-t border-line-strong">
        <dl className="grid grid-cols-2 gap-px border-b border-line sm:grid-cols-4">
          <div className="flex flex-col gap-2 py-5 pe-4">
            <dt className="text-2xs uppercase tracking-label text-muted">{t("order.number")}</dt>
            <dd className="flex items-center gap-1 font-medium tabular-nums text-fg" dir="ltr">
              {order.id}
              <button
                type="button"
                onClick={copyId}
                aria-label={t("order.copyId")}
                className="print-hidden flex h-9 w-9 items-center justify-center text-muted hover:text-fg"
              >
                <Copy className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
              </button>
            </dd>
          </div>
          <div className="flex flex-col gap-2 py-5 pe-4">
            <dt className="text-2xs uppercase tracking-label text-muted">{t("order.date")}</dt>
            <dd className="text-sm text-fg">{formatDate(order.createdAt, locale, true)}</dd>
          </div>
          <div className="flex flex-col gap-2 py-5 pe-4">
            <dt className="text-2xs uppercase tracking-label text-muted">{t("order.status")}</dt>
            <dd>
              <OrderStatusBadge status={order.status} />
            </dd>
          </div>
          <div className="flex flex-col gap-2 py-5">
            <dt className="text-2xs uppercase tracking-label text-muted">{t("order.payment")}</dt>
            <dd className="flex items-center gap-2 text-sm text-fg">
              <Banknote className="h-4 w-4 text-muted" strokeWidth={1.5} aria-hidden />
              {t("order.paymentCod")}
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="items-title" className="py-8">
        <h2 id="items-title" className="mb-4 text-2xs uppercase tracking-label text-muted">
          {t("order.items")}
        </h2>
        <ul className="divide-y divide-line border-y border-line">
          {order.items.map((item) => (
            <li key={`${item.productId}-${item.size}`} className="flex items-center gap-4 py-4">
              <div className="relative aspect-product w-14 shrink-0 overflow-hidden bg-elevated">
                <ProductImage src={item.image} alt="" sizes="56px" />
              </div>
              <div className="flex flex-1 flex-col gap-1">
                <span className="text-sm text-fg">{item.name[locale] || item.name.en}</span>
                <span className="text-xs tabular-nums text-muted">
                  {t("order.qtyTimes", { size: item.size, qty: item.quantity })} · {formatPrice(item.price, locale)}
                </span>
              </div>
              <span className="text-sm tabular-nums text-fg">{formatPrice(item.price * item.quantity, locale)}</span>
            </li>
          ))}
        </ul>
        <dl className="ms-auto mt-6 flex max-w-xs flex-col gap-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">{t("cart.subtotal")}</dt>
            <dd className="tabular-nums text-fg">{formatPrice(order.subtotal, locale)}</dd>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between">
              <dt className="text-muted">
                {t("cart.discount")}
                {order.discountCode ? ` (${order.discountCode})` : ""}
              </dt>
              <dd className="tabular-nums text-fg">-{formatPrice(order.discount, locale)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-muted">{t("cart.shipping")}</dt>
            <dd className="tabular-nums text-fg">
              {order.deliveryFee > 0 ? formatPrice(order.deliveryFee, locale) : t("cart.shippingFree")}
            </dd>
          </div>
          <div className="mt-2 flex justify-between border-t border-line pt-3">
            <dt className="text-xs uppercase leading-6 tracking-label text-fg">{t("cart.total")}</dt>
            <dd className="text-base font-medium tabular-nums text-fg">{formatPrice(order.total, locale)}</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="customer-title" className="border-t border-line py-8">
        <h2 id="customer-title" className="mb-4 text-2xs uppercase tracking-label text-muted">
          {t("order.customer")}
        </h2>
        <address className="flex flex-col gap-1 text-sm not-italic leading-relaxed text-fg">
          <span>{order.customer.fullName}</span>
          <span dir="ltr" className="rtl:text-right">
            {formatPhone(order.customer.phone)}
          </span>
          {order.customer.email && (
            <span dir="ltr" className="rtl:text-right">
              {order.customer.email}
            </span>
          )}
          <span>{order.customer.address}</span>
          <span>{order.customer.city}</span>
        </address>
        {order.customer.notes && (
          <p className="mt-4 text-sm text-muted">
            <span className="text-2xs uppercase tracking-label">{t("order.notes")}: </span>
            {order.customer.notes}
          </p>
        )}
      </section>

      <div className="print-hidden flex flex-col gap-3 border-t border-line pt-8 sm:flex-row">
        {signedIn && order.userId && (
          <Link href="/account?tab=orders" className={buttonClasses("ghost", "md")}>
            {t("order.backToOrders")}
          </Link>
        )}
        <Link href="/shop" className={buttonClasses("secondary", "md", "flex-1")}>
          {t("common.continueShopping")}
        </Link>
        <button type="button" onClick={() => window.print()} className={buttonClasses("ghost", "md")}>
          <Printer className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          {t("order.print")}
        </button>
      </div>
    </div>
  );
}
