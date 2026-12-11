"use client";

import Link from "next/link";
import { Trash2 } from "lucide-react";
import { ProductImage } from "@/components/product/ProductImage";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import type { CartLine } from "@/lib/hooks/useCart";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useCartStore } from "@/lib/store/cartStore";
import { formatPrice } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

export function CartLineItem({ line, onNavigate }: { line: CartLine; onNavigate?: () => void }) {
  const { t, l, locale } = useTranslation();
  const setQuantity = useCartStore((s) => s.setQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const { product } = line;
  if (!product) {
    return (
      <li className="flex items-center justify-between gap-4 py-5">
        <p className="text-sm text-muted">{t("cart.itemUnavailable")}</p>
        <button
          type="button"
          onClick={() => removeItem(line.productId, line.size)}
          className="flex h-11 w-11 items-center justify-center text-muted hover:text-fg"
          aria-label={t("common.remove")}
        >
          <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
        </button>
      </li>
    );
  }

  const name = l(product.name);
  const href = `/product/${product.slug}`;

  return (
    <li className="flex gap-4 py-5">
      <Link
        href={href}
        onClick={onNavigate}
        className="relative aspect-product w-20 shrink-0 overflow-hidden bg-elevated sm:w-24"
        tabIndex={-1}
        aria-hidden
      >
        <ProductImage src={product.images[0] ?? ""} alt="" sizes="96px" className={cn(line.state === "unavailable" && "opacity-40")} />
      </Link>
      <div className="flex flex-1 flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <Link href={href} onClick={onNavigate} className="link-underline text-sm leading-snug text-fg">
              {name}
            </Link>
            <span className="text-2xs uppercase tracking-label text-muted">{t("cart.size", { size: line.size })}</span>
          </div>
          <p className="text-sm tabular-nums text-fg">{formatPrice(product.price * line.quantity, locale)}</p>
        </div>

        {line.state === "unavailable" ? (
          <p className="text-xs text-danger">{t("cart.itemUnavailable")}</p>
        ) : line.state === "reduced" ? (
          <p className="text-xs text-danger">{t("cart.itemReduced", { count: line.available })}</p>
        ) : null}

        <div className="flex items-center justify-between">
          {line.state === "unavailable" ? (
            <span />
          ) : (
            <QuantityStepper
              size="sm"
              value={Math.min(line.quantity, line.available)}
              max={line.available}
              onChange={(q) => setQuantity(line.productId, line.size, q, line.available)}
              label={t("cart.qty")}
              decreaseLabel={t("product.decrease")}
              increaseLabel={t("product.increase")}
            />
          )}
          <button
            type="button"
            onClick={() => removeItem(line.productId, line.size)}
            aria-label={t("cart.remove", { name })}
            className="flex h-11 w-11 items-center justify-center text-muted transition-colors hover:text-fg"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          </button>
        </div>
      </div>
    </li>
  );
}
