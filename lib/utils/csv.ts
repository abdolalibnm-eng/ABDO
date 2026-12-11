import type { Order } from "@/types";

function escapeCell(value: string | number): string {
  const s = String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV with one row per order. UTF-8 BOM so Excel renders Arabic correctly. */
export function ordersToCsv(orders: Order[]): string {
  const header = [
    "Order ID",
    "Date",
    "Status",
    "Customer",
    "Phone",
    "City",
    "Address",
    "Notes",
    "Items",
    "Subtotal (MAD)",
    "Discount (MAD)",
    "Discount code",
    "Delivery (MAD)",
    "Total (MAD)",
  ];
  const rows = orders.map((o) => [
    o.id,
    o.createdAt,
    o.status,
    o.customer.fullName,
    o.customer.phone,
    o.customer.city,
    o.customer.address,
    o.customer.notes,
    o.items.map((i) => `${i.name.en} (${i.size}) x${i.quantity} @ ${i.price}`).join(" | "),
    o.subtotal,
    o.discount,
    o.discountCode ?? "",
    o.deliveryFee,
    o.total,
  ]);
  return "﻿" + [header, ...rows].map((r) => r.map(escapeCell).join(",")).join("\r\n");
}
