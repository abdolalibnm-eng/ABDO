"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { useDebounce } from "@/lib/hooks/useDebounce";
import type { ShopFilters } from "@/lib/hooks/useShopFilters";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { cn } from "@/lib/utils/cn";
import { CATEGORIES, SIZES, type Category, type Size } from "@/types";

interface FiltersProps {
  filters: ShopFilters;
  update: (patch: Partial<ShopFilters>) => void;
  priceBounds: { min: number; max: number };
  counts: Record<Category, number>;
}

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    // Divider on a wrapper: a border on <fieldset> would be cut by its <legend>.
    <div className="border-t border-line py-6 first:border-t-0 first:pt-0">
      <fieldset>
        <legend className="mb-4 text-2xs uppercase tracking-label text-muted">{title}</legend>
        {children}
      </fieldset>
    </div>
  );
}

function CheckRow({
  checked,
  onChange,
  label,
  count,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  count?: number;
}) {
  return (
    <label className="group flex min-h-11 cursor-pointer items-center gap-3 text-sm text-fg">
      <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
      <span
        aria-hidden
        className={cn(
          "flex h-4 w-4 items-center justify-center rounded-sm border transition-colors duration-150 peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
          checked ? "border-fg bg-fg" : "border-line-strong group-hover:border-fg",
        )}
      >
        {checked && <Check className="h-3 w-3 text-bg" strokeWidth={2.5} />}
      </span>
      <span className="flex-1">{label}</span>
      {count !== undefined && <span className="text-xs tabular-nums text-muted">{count}</span>}
    </label>
  );
}

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function Filters({ filters, update, priceBounds, counts }: FiltersProps) {
  const { t } = useTranslation();
  const minId = useId();
  const maxId = useId();
  const [min, setMin] = useState(filters.min?.toString() ?? "");
  const [max, setMax] = useState(filters.max?.toString() ?? "");
  const debouncedMin = useDebounce(min, 400);
  const debouncedMax = useDebounce(max, 400);

  // Keep inputs in sync when the URL changes elsewhere (e.g. "Clear all").
  useEffect(() => setMin(filters.min?.toString() ?? ""), [filters.min]);
  useEffect(() => setMax(filters.max?.toString() ?? ""), [filters.max]);

  useEffect(() => {
    const nextMin = debouncedMin === "" ? null : Math.max(0, Math.round(Number(debouncedMin)));
    const nextMax = debouncedMax === "" ? null : Math.max(0, Math.round(Number(debouncedMax)));
    const validMin = nextMin === null || Number.isFinite(nextMin) ? nextMin : null;
    const validMax = nextMax === null || Number.isFinite(nextMax) ? nextMax : null;
    if (validMin !== filters.min || validMax !== filters.max) update({ min: validMin, max: validMax });
    // Only react to debounced input values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedMin, debouncedMax]);

  return (
    <div>
      <FilterGroup title={t("shop.category")}>
        {CATEGORIES.map((c) => (
          <CheckRow
            key={c}
            checked={filters.categories.includes(c)}
            onChange={() => update({ categories: toggle(filters.categories, c) })}
            label={t(`categories.${c}`)}
            count={counts[c]}
          />
        ))}
      </FilterGroup>

      <FilterGroup title={t("shop.size")}>
        <div role="group" className="flex flex-wrap gap-2">
          {SIZES.map((s: Size) => (
            <button
              key={s}
              type="button"
              aria-pressed={filters.sizes.includes(s)}
              onClick={() => update({ sizes: toggle(filters.sizes, s) })}
              className={cn(
                "flex h-11 min-w-12 items-center justify-center rounded-sm border px-3 text-sm transition-colors duration-150",
                filters.sizes.includes(s) ? "border-fg bg-fg text-bg" : "border-line-strong text-fg hover:border-fg",
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title={t("shop.availability")}>
        <CheckRow
          checked={filters.availability === "in"}
          onChange={() => update({ availability: filters.availability === "in" ? null : "in" })}
          label={t("shop.inStock")}
        />
        <CheckRow
          checked={filters.availability === "out"}
          onChange={() => update({ availability: filters.availability === "out" ? null : "out" })}
          label={t("shop.soldOut")}
        />
      </FilterGroup>

      <FilterGroup title={t("shop.price")}>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={minId} className="text-2xs uppercase tracking-label text-muted">
              {t("shop.minPrice")}
            </label>
            <Input
              id={minId}
              type="number"
              inputMode="numeric"
              min={0}
              placeholder={String(priceBounds.min)}
              value={min}
              onChange={(e) => setMin(e.target.value)}
              className="h-11"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={maxId} className="text-2xs uppercase tracking-label text-muted">
              {t("shop.maxPrice")}
            </label>
            <Input
              id={maxId}
              type="number"
              inputMode="numeric"
              min={0}
              placeholder={String(priceBounds.max)}
              value={max}
              onChange={(e) => setMax(e.target.value)}
              className="h-11"
            />
          </div>
        </div>
      </FilterGroup>
    </div>
  );
}
