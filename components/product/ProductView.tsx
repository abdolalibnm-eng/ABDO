"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Banknote, Check, PackageOpen, Ruler } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { SizePill } from "@/components/ui/SizePill";
import { Skeleton, SkeletonText } from "@/components/ui/Skeleton";
import { Tabs } from "@/components/ui/Tabs";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useCartStore } from "@/lib/store/cartStore";
import { useHydrated } from "@/lib/store/hydrationStore";
import { useProductStore } from "@/lib/store/productStore";
import { toast } from "@/lib/store/toastStore";
import { useUiStore } from "@/lib/store/uiStore";
import { formatPrice } from "@/lib/utils/format";
import { isLowStock, isSoldOut, totalStock } from "@/lib/utils/stock";
import { cn } from "@/lib/utils/cn";
import { SIZES, type Size } from "@/types";
import { Price } from "./Price";
import { ProductGallery } from "./ProductGallery";
import { WishlistButton } from "./WishlistButton";
import { RelatedProducts } from "./RelatedProducts";
import { SizeGuide } from "./SizeGuide";

export function ProductView({ slug }: { slug: string }) {
  const { t, l, locale } = useTranslation();
  const status = useProductStore((s) => s.status);
  const product = useProductStore((s) => s.products.find((p) => p.slug === slug && p.isActive));
  const hydrated = useHydrated();
  const addItem = useCartStore((s) => s.addItem);
  const cartItems = useCartStore((s) => s.items);
  const setCartOpen = useUiStore((s) => s.setCartOpen);

  const [size, setSize] = useState<Size | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [guideOpen, setGuideOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const addedTimer = useRef<number | undefined>(undefined);

  // Reset selection when navigating between products.
  useEffect(() => {
    setSize(null);
    setQuantity(1);
  }, [slug]);

  // If the selected size sells out (e.g. other tab / admin), drop the selection.
  useEffect(() => {
    if (product && size && product.stock[size] === 0) setSize(null);
  }, [product, size]);

  useEffect(() => () => window.clearTimeout(addedTimer.current), []);

  const inCart = useMemo(() => {
    if (!product || !size || !hydrated) return 0;
    return cartItems.find((i) => i.productId === product.id && i.size === size)?.quantity ?? 0;
  }, [cartItems, product, size, hydrated]);

  if (status !== "ready") return <ProductSkeleton />;

  if (!product) {
    return (
      <div className="pt-header">
        <EmptyState
          icon={PackageOpen}
          message={t("product.notFound")}
          className="min-h-[60vh]"
          action={
            <Link href="/shop" className={buttonClasses("primary")}>
              {t("product.notFoundCta")}
            </Link>
          }
        />
      </div>
    );
  }

  const name = l(product.name);
  const soldOut = isSoldOut(product);
  const sizeStock = size ? product.stock[size] : 0;
  const remainingForCart = Math.max(0, sizeStock - inCart);
  const maxQty = Math.max(1, remainingForCart);
  const atMax = size !== null && remainingForCart === 0;
  const canAdd = size !== null && !soldOut && !atMax;

  const handleAdd = () => {
    if (!size || !canAdd) return;
    const added = addItem(product.id, size, Math.min(quantity, remainingForCart), sizeStock);
    if (added === 0) {
      toast(t("product.maxReached"), { variant: "error" });
      return;
    }
    toast(t("product.addedToast", { name, size }), {
      variant: "success",
      action: { label: t("product.viewCart"), onClick: () => setCartOpen(true) },
    });
    setQuantity(1);
    setJustAdded(true);
    window.clearTimeout(addedTimer.current);
    addedTimer.current = window.setTimeout(() => setJustAdded(false), 1600);
  };

  const ctaLabel = soldOut
    ? t("product.soldOutCta")
    : !size
      ? t("product.chooseSizeFirst")
      : justAdded
        ? t("product.added")
        : t("product.addToCart");

  return (
    <>
      <div className="mx-auto max-w-site px-0 pb-28 pt-header sm:px-6 md:pb-24 md:pt-[calc(theme(spacing.header)+2rem)] lg:px-10">
        <div className="grid gap-8 md:grid-cols-12 md:gap-10 xl:gap-16">
          <div className="md:col-span-7">
            <ProductGallery images={product.images} name={name} />
          </div>

          <div className="px-6 sm:px-0 md:col-span-5">
            <div className="flex flex-col gap-8 md:sticky md:top-[calc(theme(spacing.header)+2rem)]">
              <div className="flex flex-col gap-4">
                <nav aria-label="Breadcrumb" className="text-2xs uppercase tracking-label text-muted">
                  <ol className="flex items-center gap-2">
                    <li>
                      <Link href="/shop" className="link-underline">
                        {t("nav.shop")}
                      </Link>
                    </li>
                    <li aria-hidden>/</li>
                    <li>
                      <Link href={`/shop?category=${product.category}`} className="link-underline">
                        {t(`categories.${product.category}`)}
                      </Link>
                    </li>
                  </ol>
                </nav>
                <h1 className="text-3xl font-semibold uppercase leading-[1.05] tracking-tight text-fg sm:text-4xl">{name}</h1>
                <Price price={product.price} compareAtPrice={product.compareAtPrice} size="lg" />
                <div className="flex flex-wrap gap-2">
                  {soldOut && <Badge variant="solid">{t("product.soldOut")}</Badge>}
                  {!soldOut && isLowStock(product) && (
                    <Badge variant="outline">{t("product.onlyLeft", { count: totalStock(product) })}</Badge>
                  )}
                  {product.compareAtPrice && product.compareAtPrice > product.price && (
                    <Badge>{t("product.sale")}</Badge>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span id="size-label" className="text-2xs uppercase tracking-label text-muted">
                    {t("product.selectSize")}
                  </span>
                  <button
                    type="button"
                    onClick={() => setGuideOpen(true)}
                    className="flex h-11 items-center gap-2 text-2xs uppercase tracking-label text-fg"
                  >
                    <Ruler className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                    <span className="link-underline">{t("product.sizeGuide")}</span>
                  </button>
                </div>
                <div role="radiogroup" aria-labelledby="size-label" className="grid grid-cols-4 gap-2">
                  {SIZES.map((s) => {
                    const available = product.stock[s] > 0;
                    return (
                      <SizePill
                        key={s}
                        size={s}
                        available={available}
                        selected={size === s}
                        onSelect={() => {
                          setSize(s);
                          setQuantity(1);
                        }}
                        ariaLabel={
                          available
                            ? t("product.sizeAvailable", { size: s, count: product.stock[s] })
                            : t("product.sizeUnavailable", { size: s })
                        }
                      />
                    );
                  })}
                </div>
                <p aria-live="polite" className="min-h-5 text-xs text-muted">
                  {size &&
                    (sizeStock === 1
                      ? t("product.lastOne")
                      : t("product.inStockCount", { count: sizeStock }))}
                  {atMax && <span className="block pt-1 text-danger">{t("product.maxReached")}</span>}
                </p>
              </div>

              <div className="hidden flex-col gap-3 md:flex">
                <div className="flex gap-3">
                  <QuantityStepper
                    value={Math.min(quantity, maxQty)}
                    max={maxQty}
                    onChange={setQuantity}
                    disabled={!canAdd}
                    label={t("product.quantity")}
                    decreaseLabel={t("product.decrease")}
                    increaseLabel={t("product.increase")}
                  />
                  <Button size="lg" className="flex-1" disabled={!canAdd} onClick={handleAdd}>
                    {justAdded && <Check className="h-4 w-4" strokeWidth={1.5} aria-hidden />}
                    {ctaLabel}
                  </Button>
                  <WishlistButton productId={product.id} name={name} variant="inline" className="h-14 w-14 shrink-0" />
                </div>
              </div>

              {/* Mobile quantity (CTA lives in the sticky bar) */}
              <div className="flex items-center justify-between md:hidden">
                <QuantityStepper
                  value={Math.min(quantity, maxQty)}
                  max={maxQty}
                  onChange={setQuantity}
                  disabled={!canAdd}
                  label={t("product.quantity")}
                  decreaseLabel={t("product.decrease")}
                  increaseLabel={t("product.increase")}
                />
                <WishlistButton productId={product.id} name={name} variant="inline" />
              </div>

              <p className="flex items-start gap-3 border-y border-line py-4 text-xs leading-relaxed text-muted">
                <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={1.5} aria-hidden />
                {t("product.codNotice")}
              </p>

              <Tabs
                items={[
                  { id: "description", label: t("product.description"), content: <p>{l(product.description)}</p> },
                  { id: "fabric", label: t("product.fabric"), content: <p>{l(product.fabric)}</p> },
                  { id: "fit", label: t("product.fit"), content: <p>{l(product.fit)}</p> },
                  { id: "care", label: t("product.care"), content: <p>{l(product.care)}</p> },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="px-6 sm:px-0">
          <RelatedProducts product={product} />
        </div>
      </div>

      {/* Sticky add-to-cart bar, mobile only */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 md:hidden">
        <div className="flex items-center gap-4">
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-xs text-muted">
              {name}
              {size ? ` / ${size}` : ""}
            </span>
            <span className="text-sm tabular-nums text-fg">{formatPrice(product.price, locale)}</span>
          </div>
          <Button size="lg" className={cn("shrink-0 px-6")} disabled={!canAdd} onClick={handleAdd}>
            {justAdded && <Check className="h-4 w-4" strokeWidth={1.5} aria-hidden />}
            {ctaLabel}
          </Button>
        </div>
      </div>

      <SizeGuide open={guideOpen} onClose={() => setGuideOpen(false)} category={product.category} />
    </>
  );
}

function ProductSkeleton() {
  return (
    <div className="mx-auto max-w-site pb-24 pt-header sm:px-6 md:pt-[calc(theme(spacing.header)+2rem)] lg:px-10" aria-busy="true">
      <div className="grid gap-8 md:grid-cols-12 md:gap-10 xl:gap-16">
        <div className="md:col-span-7">
          <Skeleton className="aspect-product w-full rounded-none" />
        </div>
        <div className="flex flex-col gap-6 px-6 sm:px-0 md:col-span-5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-5 w-28" />
          <div className="grid grid-cols-4 gap-2">
            {SIZES.map((s) => (
              <Skeleton key={s} className="h-12" />
            ))}
          </div>
          <Skeleton className="h-14 w-full" />
          <SkeletonText lines={4} />
        </div>
      </div>
    </div>
  );
}
