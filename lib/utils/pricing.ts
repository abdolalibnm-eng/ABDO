/** Bulk price tool math (admin). Prices are whole MAD. */

export interface PriceAdjustment {
  direction: "increase" | "decrease";
  kind: "fixed" | "percent";
  /** MAD for "fixed", percent for "percent". */
  amount: number;
  /** Round results to the nearest price ending in 9 (349, 399 ...). */
  roundToNine: boolean;
}

/** Nearest whole price ending in 9 (352 → 349, 395 → 399), never below 9. */
export function roundToNine(price: number): number {
  return Math.max(9, Math.round((price + 1) / 10) * 10 - 1);
}

/** New price after the adjustment, or null when it would drop below 1 MAD. */
export function adjustPrice(price: number, adj: PriceAdjustment): number | null {
  const delta = adj.kind === "fixed" ? adj.amount : (price * adj.amount) / 100;
  let next = Math.round(adj.direction === "increase" ? price + delta : price - delta);
  if (adj.roundToNine) next = roundToNine(next);
  return next >= 1 ? next : null;
}

export interface PricePreviewRow {
  id: string;
  oldPrice: number;
  newPrice: number | null;
  oldCompareAt: number | null;
  /** null = no old price (none before, or it would no longer be above the new price). */
  newCompareAt: number | null;
  compareAtRemoved: boolean;
}

export function previewPriceChange(
  products: { id: string; price: number; compareAtPrice?: number }[],
  adj: PriceAdjustment,
  alsoCompareAt: boolean,
): PricePreviewRow[] {
  return products.map((p) => {
    const newPrice = adjustPrice(p.price, adj);
    const oldCompareAt = p.compareAtPrice ?? null;
    let newCompareAt = oldCompareAt !== null && alsoCompareAt ? adjustPrice(oldCompareAt, adj) : oldCompareAt;
    if (newCompareAt !== null && (newPrice === null || newCompareAt <= newPrice)) newCompareAt = null;
    return {
      id: p.id,
      oldPrice: p.price,
      newPrice,
      oldCompareAt,
      newCompareAt,
      compareAtRemoved: oldCompareAt !== null && newCompareAt === null,
    };
  });
}
