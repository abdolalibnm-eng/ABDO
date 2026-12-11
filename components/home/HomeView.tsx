"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowUpRight, Banknote, RefreshCw, Truck } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { ProductGrid } from "@/components/product/ProductGrid";
import { ProductCard, ProductCardSkeleton } from "@/components/product/ProductCard";
import { ProductImage } from "@/components/product/ProductImage";
import { categoryHref, NAV_CATEGORIES } from "@/components/layout/navLinks";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { selectActiveProducts, useProductStore } from "@/lib/store/productStore";
import { isSoldOut } from "@/lib/utils/stock";
import { Hero } from "./Hero";
import { SectionHeading } from "./SectionHeading";

export function HomeView() {
  const { t } = useTranslation();
  const products = useProductStore(useShallow(selectActiveProducts));
  const loading = useProductStore((s) => s.status !== "ready");

  const featured = useMemo(() => products.filter((p) => p.isFeatured).slice(0, 8), [products]);
  const catalog = useMemo(
    () =>
      [...products].sort((a, b) => {
        // In-stock first, newest first.
        const soldDiff = Number(isSoldOut(a)) - Number(isSoldOut(b));
        return soldDiff !== 0 ? soldDiff : b.createdAt.localeCompare(a.createdAt);
      }),
    [products],
  );
  const categoryCovers = useMemo(
    () =>
      NAV_CATEGORIES.map((c) => ({
        category: c,
        image: products.find((p) => p.category === c)?.images[0] ?? "",
      })),
    [products],
  );

  return (
    <>
      <Hero />

      {/* Featured drop: horizontal scroll row on mobile, grid on desktop */}
      <section aria-labelledby="featured-title" className="mx-auto max-w-site px-6 py-20 sm:py-28 lg:px-10">
        <SectionHeading
          id="featured-title"
          eyebrow={t("home.featuredEyebrow")}
          title={t("home.featuredTitle")}
          href="/shop"
          linkLabel={t("home.featuredCta")}
        />
        <div className="no-scrollbar -mx-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 sm:gap-5 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
          {loading
            ? Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="w-[68vw] shrink-0 snap-start sm:w-[40vw] lg:w-auto">
                  <ProductCardSkeleton />
                </div>
              ))
            : featured.slice(0, 4).map((product, i) => (
                <div key={product.id} className="w-[68vw] shrink-0 snap-start sm:w-[40vw] lg:w-auto">
                  <ProductCard product={product} priority={i < 2} sizes="(min-width: 1024px) 22vw, 68vw" />
                </div>
              ))}
        </div>
      </section>

      {/* Editorial manifesto */}
      <section aria-labelledby="manifesto-title" className="border-y border-line">
        <div className="mx-auto grid max-w-site gap-12 px-6 py-20 sm:py-28 lg:grid-cols-12 lg:px-10">
          <h2 id="manifesto-title" className="text-4xl font-semibold uppercase leading-[0.95] tracking-tight text-fg sm:text-6xl lg:col-span-6">
            {t("home.manifestoTitle")}
          </h2>
          <div className="flex flex-col gap-10 lg:col-span-5 lg:col-start-8">
            <p className="text-base leading-relaxed text-muted">{t("home.manifestoBody")}</p>
            <ul className="grid gap-6 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              {[
                { icon: Truck, title: t("home.valueDelivery"), body: t("home.valueDeliveryBody") },
                { icon: Banknote, title: t("home.valuePayment"), body: t("home.valuePaymentBody") },
                { icon: RefreshCw, title: t("home.valueExchange"), body: t("home.valueExchangeBody") },
              ].map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex flex-col gap-2 border-t border-line pt-4">
                  <Icon className="h-4 w-4 text-accent" strokeWidth={1.5} aria-hidden />
                  <p className="text-2xs uppercase tracking-label text-fg">{title}</p>
                  <p className="text-xs text-muted">{body}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Category tiles */}
      <section aria-labelledby="categories-title" className="mx-auto max-w-site px-6 py-20 sm:py-28 lg:px-10">
        <h2 id="categories-title" className="mb-10 text-2xs uppercase tracking-label text-muted">
          {t("home.categoriesTitle")}
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {categoryCovers.map(({ category, image }) => (
            <li key={category}>
              <Link href={categoryHref(category)} className="group relative block aspect-product overflow-hidden bg-surface">
                {loading ? (
                  <div className="absolute inset-0 animate-shimmer bg-surface" aria-hidden />
                ) : (
                  <ProductImage
                    src={image}
                    alt=""
                    sizes="(min-width: 1024px) 22vw, 50vw"
                    className="opacity-80 transition duration-300 ease-out group-hover:scale-[1.02] group-hover:opacity-100 motion-reduce:group-hover:scale-100"
                  />
                )}
                <div aria-hidden className="absolute inset-0 bg-bg/30" />
                <span className="absolute inset-x-4 bottom-4 flex items-center justify-between text-sm font-medium uppercase tracking-label text-fg">
                  {t(`categories.${category}`)}
                  <ArrowUpRight className="rtl-flip h-4 w-4" strokeWidth={1.5} aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Full catalog (hero CTA target) */}
      <section
        id="catalog"
        tabIndex={-1}
        aria-labelledby="catalog-title"
        className="mx-auto max-w-site scroll-mt-header px-6 pb-24 focus:outline-none lg:px-10"
      >
        <SectionHeading
          id="catalog-title"
          eyebrow={t("home.catalogEyebrow")}
          title={t("home.catalogTitle")}
          href="/shop"
          linkLabel={t("common.viewAll")}
        />
        <ProductGrid products={catalog} loading={loading} />
      </section>
    </>
  );
}
