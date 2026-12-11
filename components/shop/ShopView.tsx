"use client";

import { useMemo, useState } from "react";
import { SearchX, SlidersHorizontal, X } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { ProductGrid } from "@/components/product/ProductGrid";
import { Button } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Select";
import { applyShopFilters, useShopFilters, type SortOption } from "@/lib/hooks/useShopFilters";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { selectActiveProducts, useProductStore } from "@/lib/store/productStore";
import { CATEGORIES, type Category } from "@/types";
import { Filters } from "./Filters";

export function ShopView() {
  const { t } = useTranslation();
  const products = useProductStore(useShallow(selectActiveProducts));
  const loading = useProductStore((s) => s.status !== "ready");
  const { filters, update, clear, activeCount } = useShopFilters();
  const [sheetOpen, setSheetOpen] = useState(false);

  const categoryLabel = (c: Category) => t(`categories.${c}`);
  const results = useMemo(
    () => applyShopFilters(products, filters, (c) => t(`categories.${c}`)),
    [products, filters, t],
  );

  const priceBounds = useMemo(() => {
    if (products.length === 0) return { min: 0, max: 0 };
    const prices = products.map((p) => p.price);
    return { min: Math.min(...prices), max: Math.max(...prices) };
  }, [products]);

  const counts = useMemo(() => {
    const base = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<Category, number>;
    for (const p of products) base[p.category] += 1;
    return base;
  }, [products]);

  const title =
    filters.categories.length === 1 && filters.categories[0]
      ? categoryLabel(filters.categories[0])
      : t("shop.allProducts");

  const countLabel = results.length === 1 ? t("shop.resultCountOne") : t("shop.resultCount", { count: results.length });

  const sortSelect = (
    <Select
      aria-label={t("shop.sortBy")}
      value={filters.sort}
      onChange={(e) => update({ sort: e.target.value as SortOption })}
      options={[
        { value: "newest", label: t("shop.sortNewest") },
        { value: "price-asc", label: t("shop.sortPriceAsc") },
        { value: "price-desc", label: t("shop.sortPriceDesc") },
      ]}
      className="h-11 border-line-strong bg-transparent text-xs uppercase tracking-label"
      wrapperClassName="w-full sm:w-60"
    />
  );

  return (
    <div className="mx-auto max-w-site px-6 pb-24 pt-[calc(theme(spacing.header)+3rem)] lg:px-10">
      <header className="mb-10 flex flex-col gap-4 border-b border-line pb-8">
        <p className="text-2xs uppercase tracking-label text-muted">{t("shop.title")}</p>
        <h1 className="text-4xl font-semibold uppercase tracking-tight text-fg sm:text-6xl">{title}</h1>
        {filters.q && (
          <div className="flex items-center gap-3 text-sm text-muted">
            <span>{t("shop.searchingFor", { query: filters.q })}</span>
            <button
              type="button"
              onClick={() => update({ q: "" })}
              className="flex h-9 items-center gap-1 text-2xs uppercase tracking-label text-fg"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
              {t("shop.clearSearch")}
            </button>
          </div>
        )}
      </header>

      <div className="grid gap-10 lg:grid-cols-[15rem_1fr] xl:gap-16">
        <aside aria-label={t("shop.filters")} className="hidden lg:block">
          <div className="sticky top-[calc(theme(spacing.header)+2rem)]">
            <div className="mb-6 flex h-11 items-center justify-between">
              <h2 className="text-xs uppercase tracking-label text-fg">{t("shop.filters")}</h2>
              {activeCount > 0 && (
                <Button variant="link" onClick={clear}>
                  {t("shop.clearAll")}
                </Button>
              )}
            </div>
            <Filters filters={filters} update={update} priceBounds={priceBounds} counts={counts} />
          </div>
        </aside>

        <section aria-labelledby="results-count">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p id="results-count" aria-live="polite" className="order-2 text-xs uppercase tracking-label text-muted sm:order-1">
              {loading ? t("common.loading") : countLabel}
            </p>
            <div className="order-1 flex gap-3 sm:order-2">
              <Button variant="secondary" className="flex-1 lg:hidden" onClick={() => setSheetOpen(true)}>
                <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                {activeCount > 0 ? t("shop.filtersCount", { count: activeCount }) : t("shop.filters")}
              </Button>
              <div className="flex-1 sm:flex-none">{sortSelect}</div>
            </div>
          </div>

          {!loading && results.length === 0 ? (
            <EmptyState
              icon={SearchX}
              message={t("shop.noResults")}
              action={
                <Button
                  variant="primary"
                  onClick={() =>
                    update({ q: "", categories: [], sizes: [], availability: null, min: null, max: null })
                  }
                >
                  {t("shop.noResultsCta")}
                </Button>
              }
            />
          ) : (
            <ProductGrid products={results} loading={loading} priorityCount={4} className="xl:grid-cols-3" />
          )}
        </section>
      </div>

      <Drawer
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        side="bottom"
        title={t("shop.filters")}
        closeLabel={t("common.close")}
        headerExtra={
          activeCount > 0 ? (
            <Button variant="link" onClick={clear} className="me-2">
              {t("shop.clearAll")}
            </Button>
          ) : undefined
        }
        footer={
          <div className="p-4">
            <Button fullWidth size="lg" onClick={() => setSheetOpen(false)}>
              {t("shop.showResults", { count: results.length })}
            </Button>
          </div>
        }
      >
        <div className="p-6">
          <Filters filters={filters} update={update} priceBounds={priceBounds} counts={counts} />
        </div>
      </Drawer>
    </div>
  );
}

export function ShopFallback() {
  return (
    <div className="mx-auto max-w-site px-6 pb-24 pt-[calc(theme(spacing.header)+3rem)] lg:px-10">
      <div className="mb-10 h-24 animate-shimmer border-b border-line" aria-hidden />
      <ProductGrid products={[]} loading />
    </div>
  );
}
