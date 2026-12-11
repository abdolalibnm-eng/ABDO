"use client";

import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useDiscountStore } from "@/lib/store/discountStore";
import { useOrderStore } from "@/lib/store/orderStore";
import { useProductStore } from "@/lib/store/productStore";
import { formatBytes, getStorageUsage, type StorageUsage } from "@/lib/utils/storage";

/** Re-measures LocalStorage whenever store data changes. */
export function useStorageUsage(): StorageUsage | null {
  const products = useProductStore((s) => s.products);
  const orders = useOrderStore((s) => s.orders);
  const discounts = useDiscountStore((s) => s.discounts);
  const [usage, setUsage] = useState<StorageUsage | null>(null);
  useEffect(() => setUsage(getStorageUsage()), [products, orders, discounts]);
  return usage;
}

export function StorageWarning() {
  const { t } = useTranslation();
  const usage = useStorageUsage();
  if (!usage?.nearFull) return null;
  return (
    <div role="alert" className="flex items-start gap-3 border border-danger px-4 py-3 text-sm text-fg">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" strokeWidth={1.5} aria-hidden />
      <p>
        {t("admin.storageNearFull", {
          percent: Math.round(usage.ratio * 100),
          used: formatBytes(usage.usedBytes),
          budget: formatBytes(usage.budgetBytes),
        })}
      </p>
    </div>
  );
}
