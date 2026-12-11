"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { SizePill } from "@/components/ui/SizePill";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { isLowStock, isSoldOut, totalStock } from "@/lib/utils/stock";
import { cn } from "@/lib/utils/cn";
import { SIZES, type Product } from "@/types";
import { Price } from "./Price";
import { ProductImage } from "./ProductImage";
import { WishlistButton } from "./WishlistButton";

interface ProductCardProps {
  product: Product;
  priority?: boolean;
  sizes?: string;
}

export function ProductCard({
  product,
  priority,
  sizes = "(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 50vw",
}: ProductCardProps) {
  const { t, l } = useTranslation();
  const name = l(product.name);
  const soldOut = isSoldOut(product);
  const low = isLowStock(product);
  const onSale = product.compareAtPrice !== undefined && product.compareAtPrice > product.price;
  const [primary, secondary] = product.images;

  return (
    <article className="group relative flex flex-col">
      <Link
        href={`/product/${product.slug}`}
        className="relative block aspect-product overflow-hidden bg-surface"
        aria-label={name}
      >
        <ProductImage
          src={primary ?? ""}
          alt={name}
          sizes={sizes}
          priority={priority}
          className={cn(
            "transition duration-300 ease-out",
            secondary && "md:group-hover:opacity-0",
            soldOut && "opacity-60",
          )}
        />
        {secondary && (
          <ProductImage
            src={secondary}
            alt=""
            sizes={sizes}
            className="hidden opacity-0 transition-opacity duration-300 ease-out md:block md:group-hover:opacity-100"
          />
        )}
        <div className="absolute start-3 top-3 flex flex-col items-start gap-1.5">
          {soldOut ? (
            <Badge variant="solid">{t("product.soldOut")}</Badge>
          ) : (
            <>
              {onSale && <Badge variant="default">{t("product.sale")}</Badge>}
              {low && <Badge variant="outline" className="bg-bg">{t("product.onlyLeft", { count: totalStock(product) })}</Badge>}
            </>
          )}
        </div>
      </Link>
      <WishlistButton productId={product.id} name={name} className="absolute end-1 top-1" />

      <div className="flex flex-col gap-1.5 pt-3">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-sm leading-snug text-fg">
            <Link href={`/product/${product.slug}`} className="link-underline">
              {name}
            </Link>
          </h3>
        </div>
        <Price price={product.price} compareAtPrice={product.compareAtPrice} />
        <div className="-ms-1 flex gap-0.5" aria-label={t("product.size")}>
          {SIZES.map((size) => (
            <SizePill
              key={size}
              size={size}
              variant="static"
              available={product.stock[size] > 0}
              ariaLabel={
                product.stock[size] > 0
                  ? t("product.sizeAvailable", { size, count: product.stock[size] })
                  : t("product.sizeUnavailable", { size })
              }
            />
          ))}
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div aria-hidden className="flex flex-col">
      <div className="aspect-product animate-shimmer bg-surface" />
      <div className="flex flex-col gap-2 pt-3">
        <div className="h-3.5 w-3/4 animate-shimmer rounded-sm bg-elevated" />
        <div className="h-3.5 w-1/3 animate-shimmer rounded-sm bg-elevated" />
        <div className="h-3 w-1/2 animate-shimmer rounded-sm bg-elevated" />
      </div>
    </div>
  );
}
