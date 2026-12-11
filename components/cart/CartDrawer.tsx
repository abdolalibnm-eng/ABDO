"use client";

import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { buttonClasses } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useCart } from "@/lib/hooks/useCart";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useCartStore } from "@/lib/store/cartStore";
import { useHydrated } from "@/lib/store/hydrationStore";
import { useProductStore } from "@/lib/store/productStore";
import { useUiStore } from "@/lib/store/uiStore";
import { cn } from "@/lib/utils/cn";
import { CartLineItem } from "./CartLineItem";
import { CartTotals } from "./CartTotals";
import { DiscountCodeInput } from "./DiscountCodeInput";

export function CartDrawer() {
  const { t } = useTranslation();
  const open = useUiStore((s) => s.cartOpen);
  const setOpen = useUiStore((s) => s.setCartOpen);
  const hydrated = useHydrated();
  const productsReady = useProductStore((s) => s.status === "ready");
  const summary = useCart();
  const replaceItems = useCartStore((s) => s.replaceItems);
  const close = () => setOpen(false);
  const loading = !hydrated || !productsReady;
  const empty = !loading && summary.lines.length === 0;

  const fixCart = () => {
    replaceItems(
      summary.lines
        .filter((l) => l.state !== "unavailable")
        .map(({ productId, size, quantity, addedAt, available }) => ({
          productId,
          size,
          addedAt,
          quantity: Math.min(quantity, available),
        })),
    );
  };

  return (
    <Drawer
      open={open}
      onClose={close}
      title={
        <>
          {t("cart.title")}
          {!loading && summary.count > 0 && (
            <span className="ms-2 text-muted">({summary.count})</span>
          )}
        </>
      }
      closeLabel={t("common.close")}
      footer={
        !loading && !empty ? (
          <div className="flex flex-col gap-5 p-6">
            <DiscountCodeInput subtotal={summary.subtotal} evaluation={summary.discountEvaluation} />
            <CartTotals summary={summary} />
            {summary.hasIssues ? (
              <div className="flex flex-col gap-3">
                <p role="alert" className="text-xs text-danger">
                  {t("cart.fixCart")}
                </p>
                <button type="button" onClick={fixCart} className={buttonClasses("secondary", "lg", "w-full")}>
                  {t("cart.updateCart")}
                </button>
              </div>
            ) : (
              <Link href="/checkout" onClick={close} className={buttonClasses("primary", "lg", "w-full")}>
                {t("cart.checkout")}
                <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={1.5} aria-hidden />
              </Link>
            )}
            <p className="text-center text-2xs text-muted">{t("cart.taxesNote")}</p>
          </div>
        ) : undefined
      }
    >
      {loading ? (
        <div className="flex flex-col gap-6 p-6" aria-busy="true">
          {[0, 1].map((i) => (
            <div key={i} className="flex gap-4">
              <Skeleton className="aspect-product w-20" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-3 w-1/4" />
              </div>
            </div>
          ))}
        </div>
      ) : empty ? (
        <EmptyState
          icon={ShoppingBag}
          message={t("cart.empty")}
          className="h-full"
          action={
            <Link href="/shop" onClick={close} className={buttonClasses("primary", "md")}>
              {t("cart.emptyCta")}
            </Link>
          }
        />
      ) : (
        <ul className={cn("divide-y divide-line px-6")}>
          {summary.lines.map((line) => (
            <CartLineItem key={`${line.productId}-${line.size}`} line={line} onNavigate={close} />
          ))}
        </ul>
      )}
    </Drawer>
  );
}
