import type {
  DiscountCode,
  Order,
  OrderStatus,
  Product,
  StockBySize,
  StockLine,
  StockReservation,
  StoreBackup,
} from "@/types";

/**
 * Persistence contracts. Every method is async so a network-backed
 * implementation (Supabase, REST, ...) can be dropped in without touching
 * stores, services or components.
 */

export interface ProductRepository {
  list(): Promise<Product[]>;
  getBySlug(slug: string): Promise<Product | null>;
  /** Insert or update by id. */
  save(product: Product): Promise<Product>;
  remove(id: string): Promise<void>;
  setStock(id: string, stock: StockBySize): Promise<Product>;
  /**
   * Atomically checks and decrements stock for every line.
   * Either all lines are reserved or none are (returns the issues).
   * Supabase: implement as a Postgres function called via rpc().
   */
  reserveStock(lines: StockLine[]): Promise<StockReservation>;
  /** Returns stock (e.g. when an order is cancelled). Unknown products are skipped. */
  releaseStock(lines: StockLine[]): Promise<void>;
}

export interface OrderRepository {
  list(): Promise<Order[]>;
  getById(id: string): Promise<Order | null>;
  create(order: Order): Promise<Order>;
  updateStatus(id: string, status: OrderStatus): Promise<Order>;
}

export interface DiscountRepository {
  list(): Promise<DiscountCode[]>;
  getByCode(code: string): Promise<DiscountCode | null>;
  save(discount: DiscountCode): Promise<DiscountCode>;
  remove(code: string): Promise<void>;
  incrementUsage(code: string): Promise<void>;
}

export interface BackupRepository {
  exportAll(): Promise<StoreBackup>;
  importAll(backup: StoreBackup): Promise<void>;
  resetToSeed(): Promise<void>;
}

export interface Repositories {
  products: ProductRepository;
  orders: OrderRepository;
  discounts: DiscountRepository;
  backup: BackupRepository;
  /**
   * Notifies when data changed outside this tab (other tab, realtime feed).
   * Returns an unsubscribe function.
   */
  subscribe(listener: () => void): () => void;
}

export class RepositoryError extends Error {
  constructor(
    public readonly code: "quota" | "not-found" | "conflict" | "unknown",
    message?: string,
  ) {
    super(message ?? code);
    this.name = "RepositoryError";
  }
}
