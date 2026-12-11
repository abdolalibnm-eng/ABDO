"use client";

import { useTranslation } from "@/lib/i18n/useTranslation";
import { formatPrice } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

interface PriceProps {
  price: number;
  compareAtPrice?: number;
  className?: string;
  size?: "sm" | "lg";
}

export function Price({ price, compareAtPrice, className, size = "sm" }: PriceProps) {
  const { t, locale } = useTranslation();
  const onSale = compareAtPrice !== undefined && compareAtPrice > price;
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2 tabular-nums", size === "lg" ? "text-lg" : "text-sm", className)}>
      <span className="sr-only">{t("product.currentPrice")}</span>
      <span className="text-fg">{formatPrice(price, locale)}</span>
      {onSale && (
        <>
          <span className="sr-only">{t("product.comparePrice")}</span>
          <s className={cn("text-muted", size === "lg" ? "text-sm" : "text-xs")}>{formatPrice(compareAtPrice, locale)}</s>
        </>
      )}
    </p>
  );
}
