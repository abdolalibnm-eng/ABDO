"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Heart } from "lucide-react";
import { ProductCard } from "@/components/product/ProductCard";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useProductStore } from "@/lib/store/productStore";
import { useWishlistStore } from "@/lib/store/wishlistStore";

export function WishlistTab() {
  const { t } = useTranslation();
  const ids = useWishlistStore((s) => s.productIds);
  const status = useWishlistStore((s) => s.status);
  const load = useWishlistStore((s) => s.load);
  const products = useProductStore((s) => s.products);
  const productsReady = useProductStore((s) => s.status === "ready");

  useEffect(() => {
    if (status === "idle") void load();
  }, [status, load]);

  if (!productsReady || status === "loading" || status === "idle") {
    return (
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4" aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="aspect-product w-full" />
        ))}
      </div>
    );
  }

  // Keep the order the items were saved in; hidden or deleted products drop out.
  const items = ids.flatMap((id) => {
    const p = products.find((x) => x.id === id && x.isActive);
    return p ? [p] : [];
  });

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        message={t("account.wishlist.empty")}
        action={
          <Link href="/shop" className={buttonClasses("primary")}>
            {t("account.wishlist.emptyCta")}
          </Link>
        }
      />
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
      {items.map((p) => (
        <li key={p.id}>
          <ProductCard product={p} sizes="(min-width: 1024px) 22vw, (min-width: 768px) 30vw, 50vw" />
        </li>
      ))}
    </ul>
  );
}
