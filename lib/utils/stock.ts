import { SIZES, type Product, type Size } from "@/types";
import { STORE_CONFIG } from "@/lib/config";

export function totalStock(product: Pick<Product, "stock">): number {
  return SIZES.reduce((sum, s) => sum + product.stock[s], 0);
}

export function isSoldOut(product: Pick<Product, "stock">): boolean {
  return totalStock(product) === 0;
}

export function isLowStock(product: Pick<Product, "stock">): boolean {
  const total = totalStock(product);
  return total > 0 && total <= STORE_CONFIG.lowStockThreshold;
}

export function sizeStock(product: Pick<Product, "stock">, size: Size): number {
  return product.stock[size];
}

export function emptyStock(): Record<Size, number> {
  return { S: 0, M: 0, L: 0, XL: 0 };
}
