"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import { CATEGORIES, SIZES, type Category, type Product, type Size } from "@/types";
import { matchesQuery } from "@/lib/utils/search";
import { isSoldOut } from "@/lib/utils/stock";

export type SortOption = "newest" | "price-asc" | "price-desc";
export type Availability = "in" | "out";

export interface ShopFilters {
  categories: Category[];
  sizes: Size[];
  availability: Availability | null;
  min: number | null;
  max: number | null;
  sort: SortOption;
  q: string;
}

const SORTS: SortOption[] = ["newest", "price-asc", "price-desc"];

function parseList<T extends string>(value: string | null, allowed: readonly T[]): T[] {
  if (!value) return [];
  return value.split(",").filter((v): v is T => (allowed as readonly string[]).includes(v));
}

function parseNumber(value: string | null): number | null {
  if (value === null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}

/** Filters live in the URL so every view is shareable. */
export function useShopFilters() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters: ShopFilters = useMemo(() => {
    const availability = params.get("availability");
    const sort = params.get("sort") as SortOption | null;
    return {
      categories: parseList(params.get("category"), CATEGORIES),
      sizes: parseList(params.get("size"), SIZES),
      availability: availability === "in" || availability === "out" ? availability : null,
      min: parseNumber(params.get("min")),
      max: parseNumber(params.get("max")),
      sort: sort && SORTS.includes(sort) ? sort : "newest",
      q: params.get("q")?.trim() ?? "",
    };
  }, [params]);

  const update = useCallback(
    (patch: Partial<ShopFilters>) => {
      const next = { ...filters, ...patch };
      const sp = new URLSearchParams();
      if (next.q) sp.set("q", next.q);
      if (next.categories.length) sp.set("category", next.categories.join(","));
      if (next.sizes.length) sp.set("size", next.sizes.join(","));
      if (next.availability) sp.set("availability", next.availability);
      if (next.min !== null) sp.set("min", String(next.min));
      if (next.max !== null) sp.set("max", String(next.max));
      if (next.sort !== "newest") sp.set("sort", next.sort);
      const qs = sp.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [filters, pathname, router],
  );

  const clear = useCallback(
    () => update({ categories: [], sizes: [], availability: null, min: null, max: null }),
    [update],
  );

  const activeCount =
    filters.categories.length +
    filters.sizes.length +
    (filters.availability ? 1 : 0) +
    (filters.min !== null || filters.max !== null ? 1 : 0);

  return { filters, update, clear, activeCount };
}

export function applyShopFilters(
  products: Product[],
  filters: ShopFilters,
  categoryLabel: (c: Category) => string,
): Product[] {
  const result = products.filter((p) => {
    if (filters.q && !matchesQuery(p, filters.q, [categoryLabel(p.category)])) return false;
    if (filters.categories.length && !filters.categories.includes(p.category)) return false;
    if (filters.sizes.length && !filters.sizes.some((s) => p.stock[s] > 0)) return false;
    if (filters.availability === "in" && isSoldOut(p)) return false;
    if (filters.availability === "out" && !isSoldOut(p)) return false;
    if (filters.min !== null && p.price < filters.min) return false;
    if (filters.max !== null && p.price > filters.max) return false;
    return true;
  });

  return result.sort((a, b) => {
    if (filters.sort === "price-asc") return a.price - b.price;
    if (filters.sort === "price-desc") return b.price - a.price;
    return b.createdAt.localeCompare(a.createdAt);
  });
}
