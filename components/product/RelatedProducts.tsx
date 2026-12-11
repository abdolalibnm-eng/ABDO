"use client";

import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { selectActiveProducts, useProductStore } from "@/lib/store/productStore";
import type { Product } from "@/types";
import { ProductCard } from "./ProductCard";

export function RelatedProducts({ product }: { product: Product }) {
  const { t } = useTranslation();
  const products = useProductStore(useShallow(selectActiveProducts));

  const related = useMemo(() => {
    const sameCategory = products.filter((p) => p.category === product.category && p.id !== product.id);
    // Top up with featured pieces so the row is never empty.
    const fill = products.filter((p) => p.isFeatured && p.id !== product.id && p.category !== product.category);
    return [...sameCategory, ...fill].slice(0, 4);
  }, [products, product]);

  if (related.length === 0) return null;

  return (
    <section aria-labelledby="related-title" className="mt-24 border-t border-line pt-12">
      <h2 id="related-title" className="mb-8 text-2xl font-semibold uppercase tracking-tight text-fg sm:text-3xl">
        {t("product.youMayAlsoLike")}
      </h2>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
        {related.map((p) => (
          <li key={p.id}>
            <ProductCard product={p} sizes="(min-width: 1024px) 22vw, 50vw" />
          </li>
        ))}
      </ul>
    </section>
  );
}
