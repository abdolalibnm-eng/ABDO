"use client";

import { useTranslation } from "@/lib/i18n/useTranslation";
import { formatPrice } from "@/lib/utils/format";
import type { CartSummary } from "@/lib/hooks/useCart";

export function CartTotals({
  summary,
}: {
  summary: Pick<CartSummary, "subtotal" | "discount" | "deliveryFee" | "freeDeliveryRemaining" | "total">;
}) {
  const { t, locale } = useTranslation();
  return (
    <dl className="flex flex-col gap-2 text-sm">
      <div className="flex justify-between">
        <dt className="text-muted">{t("cart.subtotal")}</dt>
        <dd className="tabular-nums text-fg">{formatPrice(summary.subtotal, locale)}</dd>
      </div>
      {summary.discount > 0 && (
        <div className="flex justify-between">
          <dt className="text-muted">{t("cart.discount")}</dt>
          <dd className="tabular-nums text-fg">-{formatPrice(summary.discount, locale)}</dd>
        </div>
      )}
      <div className="flex justify-between">
        <dt className="text-muted">{t("cart.shipping")}</dt>
        <dd className="tabular-nums text-fg">
          {summary.deliveryFee > 0 ? formatPrice(summary.deliveryFee, locale) : t("cart.shippingFree")}
        </dd>
      </div>
      {summary.freeDeliveryRemaining !== null && (
        <p className="text-xs text-muted">
          {t("cart.freeDeliveryHint", { amount: formatPrice(summary.freeDeliveryRemaining, locale) })}
        </p>
      )}
      <div className="mt-2 flex justify-between border-t border-line pt-3 text-base">
        <dt className="uppercase tracking-label text-xs leading-6 text-fg">{t("cart.total")}</dt>
        <dd className="font-medium tabular-nums text-fg">{formatPrice(summary.total, locale)}</dd>
      </div>
    </dl>
  );
}
