"use client";

import type { Product } from "@/types";
import { cn } from "@/lib/utils/cn";
import { ProductCard, ProductCardSkeleton } from "./ProductCard";

interface ProductGridProps {
  products: Product[];
  loading?: boolean;
  skeletonCount?: number;
  className?: string;
  /** Number of leading cards to load eagerly (above the fold). */
  priorityCount?: number;
}

export function ProductGrid({ products, loading, skeletonCount = 8, className, priorityCount = 0 }: ProductGridProps) {
  const grid = cn("grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4", className);
  if (loading) {
    return (
      <div className={grid} role="status" aria-busy="true">
        {Array.from({ length: skeletonCount }, (_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    );
  }
  return (
    <ul className={grid}>
      {products.map((product, i) => (
        <li key={product.id}>
          <ProductCard product={product} priority={i < priorityCount} />
        </li>
      ))}
    </ul>
  );
}
