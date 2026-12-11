"use client";

import { Badge, type BadgeProps } from "@/components/ui/Badge";
import { useTranslation } from "@/lib/i18n/useTranslation";
import type { OrderStatus } from "@/types";

const VARIANT: Record<OrderStatus, NonNullable<BadgeProps["variant"]>> = {
  pending: "muted",
  confirmed: "outline",
  shipped: "outline",
  delivered: "solid",
  cancelled: "danger",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useTranslation();
  return <Badge variant={VARIANT[status]}>{t(`status.${status}`)}</Badge>;
}
