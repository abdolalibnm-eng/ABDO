import { buildSeedOrders, SEED_DISCOUNTS, SEED_PRODUCTS } from "@/data/seed";
import type { DiscountCode, Order, Product, StockIssue, StockLine, StoreBackup } from "@/types";
import {
  RepositoryError,
  type BackupRepository,
  type DiscountRepository,
  type OrderRepository,
  type ProductRepository,
  type Repositories,
} from "./types";

/**
 * LocalStorage implementation of the repository contracts.
 * Data is namespaced and versioned so a future schema change can migrate it.
 */

const NS = "zaza:v1";
const KEYS = {
  products: `${NS}:products`,
  orders: `${NS}:orders`,
  discounts: `${NS}:discounts`,
  seeded: `${NS}:seeded`,
} as const;

function hasStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function read<T>(key: string, fallback: T): T {
  if (!hasStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    const quota =
      err instanceof DOMException &&
      (err.name === "QuotaExceededError" || err.name === "NS_ERROR_DOM_QUOTA_REACHED");
    throw new RepositoryError(quota ? "quota" : "unknown", (err as Error).message);
  }
}

function seedIfNeeded(): void {
  if (!hasStorage() || window.localStorage.getItem(KEYS.seeded)) return;
  writeSeed();
}

function writeSeed(): void {
  write(KEYS.products, SEED_PRODUCTS);
  write(KEYS.orders, buildSeedOrders());
  write(KEYS.discounts, SEED_DISCOUNTS);
  write(KEYS.seeded, new Date().toISOString());
}

const getProducts = () => {
  seedIfNeeded();
  return read<Product[]>(KEYS.products, []);
};
const getOrders = () => {
  seedIfNeeded();
  return read<Order[]>(KEYS.orders, []);
};
const getDiscounts = () => {
  seedIfNeeded();
  return read<DiscountCode[]>(KEYS.discounts, []);
};

const products: ProductRepository = {
  async list() {
    return getProducts();
  },
  async getBySlug(slug) {
    return getProducts().find((p) => p.slug === slug) ?? null;
  },
  async save(product) {
    const all = getProducts();
    const idx = all.findIndex((p) => p.id === product.id);
    if (all.some((p) => p.slug === product.slug && p.id !== product.id)) {
      throw new RepositoryError("conflict", "slug");
    }
    if (idx === -1) all.unshift(product);
    else all[idx] = product;
    write(KEYS.products, all);
    return product;
  },
  async remove(id) {
    write(
      KEYS.products,
      getProducts().filter((p) => p.id !== id),
    );
  },
  async setStock(id, stock) {
    const all = getProducts();
    const product = all.find((p) => p.id === id);
    if (!product) throw new RepositoryError("not-found");
    product.stock = { ...stock };
    write(KEYS.products, all);
    return product;
  },
  async reserveStock(lines) {
    const all = getProducts();
    // Merge duplicate lines (same product + size) before checking.
    const merged = mergeLines(lines);
    const issues = merged.flatMap((line): StockIssue[] => {
      const product = all.find((p) => p.id === line.productId);
      if (!product || !product.isActive) {
        return [{ ...line, reason: "unavailable", available: 0 }];
      }
      const available = product.stock[line.size];
      if (available <= 0) return [{ ...line, reason: "unavailable", available: 0 }];
      if (available < line.quantity) return [{ ...line, reason: "insufficient", available }];
      return [];
    });
    if (issues.length > 0) return { ok: false, issues };
    for (const line of merged) {
      const product = all.find((p) => p.id === line.productId);
      if (product) product.stock[line.size] -= line.quantity;
    }
    write(KEYS.products, all);
    return { ok: true };
  },
  async releaseStock(lines) {
    const all = getProducts();
    for (const line of mergeLines(lines)) {
      const product = all.find((p) => p.id === line.productId);
      if (product) product.stock[line.size] += line.quantity;
    }
    write(KEYS.products, all);
  },
};

function mergeLines(lines: StockLine[]): StockLine[] {
  const map = new Map<string, StockLine>();
  for (const line of lines) {
    const key = `${line.productId}::${line.size}`;
    const existing = map.get(key);
    if (existing) existing.quantity += line.quantity;
    else map.set(key, { ...line });
  }
  return [...map.values()];
}

const orders: OrderRepository = {
  async list() {
    return getOrders();
  },
  async getById(id) {
    return getOrders().find((o) => o.id === id) ?? null;
  },
  async create(order) {
    const all = getOrders();
    if (all.some((o) => o.id === order.id)) throw new RepositoryError("conflict", "order-id");
    write(KEYS.orders, [order, ...all]);
    return order;
  },
  async updateStatus(id, status) {
    const all = getOrders();
    const order = all.find((o) => o.id === id);
    if (!order) throw new RepositoryError("not-found");
    order.status = status;
    order.updatedAt = new Date().toISOString();
    write(KEYS.orders, all);
    return order;
  },
};

const discounts: DiscountRepository = {
  async list() {
    return getDiscounts();
  },
  async getByCode(code) {
    const normalized = code.trim().toUpperCase();
    return getDiscounts().find((d) => d.code === normalized) ?? null;
  },
  async save(discount) {
    const all = getDiscounts();
    const idx = all.findIndex((d) => d.code === discount.code);
    if (idx === -1) all.unshift(discount);
    else all[idx] = discount;
    write(KEYS.discounts, all);
    return discount;
  },
  async remove(code) {
    write(
      KEYS.discounts,
      getDiscounts().filter((d) => d.code !== code),
    );
  },
  async incrementUsage(code) {
    const all = getDiscounts();
    const discount = all.find((d) => d.code === code);
    if (!discount) return;
    discount.usageCount += 1;
    write(KEYS.discounts, all);
  },
};

const backup: BackupRepository = {
  async exportAll(): Promise<StoreBackup> {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      products: getProducts(),
      orders: getOrders(),
      discounts: getDiscounts(),
    };
  },
  async importAll(data) {
    write(KEYS.products, data.products);
    write(KEYS.orders, data.orders);
    write(KEYS.discounts, data.discounts);
    write(KEYS.seeded, new Date().toISOString());
  },
  async resetToSeed() {
    writeSeed();
  },
};

const DATA_KEYS: readonly string[] = [KEYS.products, KEYS.orders, KEYS.discounts];

/** Cross-tab sync: the storage event only fires in other tabs of the same origin. */
function subscribe(listener: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const handler = (event: StorageEvent) => {
    if (event.key === null || DATA_KEYS.includes(event.key)) listener();
  };
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}

export const localStorageRepositories: Repositories = {
  products,
  orders,
  discounts,
  backup,
  subscribe,
};
