"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { CartTotals } from "@/components/cart/CartTotals";
import { DiscountCodeInput } from "@/components/cart/DiscountCodeInput";
import { ProductImage } from "@/components/product/ProductImage";
import type { CartSummary } from "@/lib/hooks/useCart";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { formatPrice } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

function SummaryBody({ summary }: { summary: CartSummary }) {
  const { t, l, locale } = useTranslation();
  return (
    <div className="flex flex-col gap-6">
      <ul className="flex flex-col gap-4">
        {summary.lines
          .filter((line) => line.product && line.state === "ok")
          .map((line) => (
            <li key={`${line.productId}-${line.size}`} className="flex items-center gap-4">
              <div className="relative aspect-product w-14 shrink-0 overflow-hidden bg-elevated">
                <ProductImage src={line.product?.images[0] ?? ""} alt="" sizes="56px" />
                <span className="absolute end-0 top-0 flex h-5 min-w-5 items-center justify-center bg-fg px-1 text-[0.625rem] font-semibold tabular-nums text-bg">
                  {line.quantity}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-0.5">
                <span className="text-sm text-fg">{line.product ? l(line.product.name) : ""}</span>
                <span className="text-2xs uppercase tracking-label text-muted">{t("cart.size", { size: line.size })}</span>
              </div>
              <span className="text-sm tabular-nums text-fg">{formatPrice(line.lineTotal, locale)}</span>
            </li>
          ))}
      </ul>
      <div className="border-t border-line pt-6">
        <DiscountCodeInput subtotal={summary.subtotal} evaluation={summary.discountEvaluation} />
      </div>
      <CartTotals summary={summary} />
    </div>
  );
}

/** Sticky sidebar on desktop, collapsible panel on mobile. */
export function OrderSummary({ summary }: { summary: CartSummary }) {
  const { t, locale } = useTranslation();
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <>
      <div className="border-y border-line lg:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="flex h-14 w-full items-center justify-between text-xs uppercase tracking-label text-fg"
        >
          <span className="flex items-center gap-2">
            {open ? t("checkout.hideSummary") : t("checkout.showSummary")}
            <ChevronDown
              className={cn("h-4 w-4 transition-transform duration-200", open && "rotate-180")}
              strokeWidth={1.5}
              aria-hidden
            />
          </span>
          <span className="text-sm normal-case tracking-normal tabular-nums">{formatPrice(summary.total, locale)}</span>
        </button>
        <div id={panelId} hidden={!open} className="pb-6">
          <SummaryBody summary={summary} />
        </div>
      </div>

      <aside aria-labelledby="summary-title" className="hidden lg:block">
        <div className="sticky top-[calc(theme(spacing.header)+2rem)] border border-line bg-surface p-8">
          <h2 id="summary-title" className="mb-6 text-xs uppercase tracking-label text-fg">
            {t("checkout.summary")}
          </h2>
          <SummaryBody summary={summary} />
        </div>
      </aside>
    </>
  );
}
