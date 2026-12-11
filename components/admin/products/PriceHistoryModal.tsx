"use client";

import { useEffect, useState } from "react";
import { ArrowRight, History } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { repositories } from "@/lib/repositories";
import { formatDate, formatPrice } from "@/lib/utils/format";
import type { PriceChange, Product } from "@/types";

/** Every price / old-price change of one product (recorded by a database trigger). */
export function PriceHistoryModal({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { t, l } = useTranslation();
  return (
    <Modal
      open={product !== null}
      onClose={onClose}
      size="md"
      title={t("admin.priceHistory.title")}
      description={product ? l(product.name) : undefined}
      closeLabel={t("common.close")}
    >
      {product && <HistoryList key={product.id + product.price + (product.compareAtPrice ?? "")} productId={product.id} />}
    </Modal>
  );
}

function HistoryList({ productId }: { productId: string }) {
  const { t, locale } = useTranslation();
  const [rows, setRows] = useState<PriceChange[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    repositories.products
      .priceHistory(productId)
      .then((r) => active && setRows(r))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [productId]);

  if (failed) return <p className="p-6 text-sm text-danger">{t("checkout.genericError")}</p>;
  if (!rows)
    return (
      <div className="flex flex-col gap-2 p-6" aria-busy="true">
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
      </div>
    );
  if (rows.length === 0) return <EmptyState icon={History} message={t("admin.priceHistory.empty")} />;

  return (
    <table className="w-full text-sm">
      <thead className="text-2xs uppercase tracking-label text-muted">
        <tr className="border-b border-line">
          <th scope="col" className="h-10 px-6 text-start font-normal">{t("admin.priceHistory.date")}</th>
          <th scope="col" className="h-10 px-3 text-end font-normal">{t("admin.priceHistory.oldPrice")}</th>
          <th scope="col" className="w-6" aria-hidden />
          <th scope="col" className="h-10 px-6 text-start font-normal">{t("admin.priceHistory.newPrice")}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {rows.map((r) => (
          <tr key={r.id}>
            <td className="px-6 py-3 text-muted">{formatDate(r.changedAt, locale, true)}</td>
            <td className="px-3 py-3 text-end tabular-nums text-muted">
              {formatPrice(r.oldPrice, locale)}
              {r.oldCompareAtPrice !== null && <span className="ms-2 text-xs line-through">{formatPrice(r.oldCompareAtPrice, locale)}</span>}
            </td>
            <td className="text-muted" aria-hidden>
              <ArrowRight className="rtl-flip h-3.5 w-3.5" strokeWidth={1.5} />
            </td>
            <td className="px-6 py-3 tabular-nums text-fg">
              {formatPrice(r.newPrice, locale)}
              {r.newCompareAtPrice !== null && (
                <span className="ms-2 text-xs text-muted line-through">{formatPrice(r.newCompareAtPrice, locale)}</span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
