import type {
  Address,
  AddressInput,
  BulkPriceChange,
  BulkProductAction,
  CartItem,
  Customer,
  CustomerSummary,
  DiscountCode,
  Locale,
  Order,
  OrderStatus,
  PriceChange,
  Product,
  Profile,
  StockBySize,
  StockIssue,
  StockLine,
  StoreSettings,
} from "@/types";

/**
 * Persistence contracts. Stores, services and components depend on these
 * interfaces only; the active implementation is chosen in ./index.ts.
 * Authorization is enforced by the database (Row Level Security + RPCs),
 * never by these classes.
 */

export interface ProductRepository {
  /** Active products for shoppers; every product for admins (RLS decides). */
  list(): Promise<Product[]>;
  getBySlug(slug: string): Promise<Product | null>;
  /** Admin: insert or update the product and its ordered images atomically. */
  save(product: Product): Promise<Product>;
  /** Admin: deletes products and the Storage files no other product still uses. */
  removeMany(ids: string[]): Promise<void>;
  /** Admin */
  setStock(id: string, stock: StockBySize): Promise<Product>;
  /** Admin: inline price edit. */
  setPrice(id: string, price: number, compareAtPrice: number | null): Promise<Product>;
  /** Admin: many prices in one transaction. */
  bulkSetPrices(changes: BulkPriceChange[]): Promise<number>;
  /** Admin: sold out / restock / hide / show for many products at once. */
  bulkAction(ids: string[], action: BulkProductAction, quantity?: number): Promise<number>;
  /** Admin: price changes, newest first. */
  priceHistory(productId: string): Promise<PriceChange[]>;
  /** Admin: uploads an already-compressed image (WebP) to the product-images bucket; returns its public URL. */
  uploadImage(file: Blob): Promise<string>;
}

export interface PlaceOrderRequest {
  lines: StockLine[];
  customer: Customer;
  discountCode: string | null;
  locale: Locale;
}

export type PlaceOrderResponse =
  | { ok: true; orderId: string; accessToken: string }
  | { ok: false; issues: StockIssue[] };

export interface OrderRepository {
  /**
   * Creates the order through the place_order() Postgres function, which
   * checks and decrements stock in one transaction (row locks), so two
   * customers can never buy the same last unit.
   */
  place(request: PlaceOrderRequest): Promise<PlaceOrderResponse>;
  /** Admin: every order. Customer: their own orders (RLS). */
  list(): Promise<Order[]>;
  /** Orders of one account (admin customers page, or the customer themselves). */
  listByUser(userId: string): Promise<Order[]>;
  /** Owner or admin, via RLS. */
  getById(id: string): Promise<Order | null>;
  /** Guest receipt: needs the secret token returned when the order was placed. */
  getGuestOrder(id: string, token: string): Promise<Order | null>;
  /** Admin: validated transition; cancelling returns stock. */
  updateStatus(id: string, status: OrderStatus): Promise<Order>;
  /** Customer: cancel their own pending order. */
  cancelOwn(id: string): Promise<Order>;
  /** Customer: link earlier guest orders placed with their verified email. */
  claimGuestOrders(): Promise<number>;
}

export interface DiscountRepository {
  /** Admin */
  list(): Promise<DiscountCode[]>;
  /** Anyone: the terms of one code, only if you already know it. */
  lookup(code: string): Promise<DiscountCode | null>;
  /** Admin */
  save(discount: DiscountCode, isNew: boolean): Promise<DiscountCode>;
  /** Admin */
  remove(code: string): Promise<void>;
}

export interface CustomerRepository {
  getProfile(userId: string): Promise<Profile | null>;
  updateProfile(userId: string, patch: Pick<Profile, "fullName" | "phone">): Promise<Profile>;

  listAddresses(userId: string): Promise<Address[]>;
  saveAddress(userId: string, address: AddressInput): Promise<Address>;
  deleteAddress(id: string): Promise<void>;
  setDefaultAddress(id: string): Promise<void>;

  /** Account cart (the guest cart lives in LocalStorage and is merged in on login). */
  getCart(userId: string): Promise<CartItem[]>;
  replaceCart(userId: string, items: CartItem[]): Promise<void>;

  getWishlist(userId: string): Promise<string[]>;
  addToWishlist(userId: string, productId: string): Promise<void>;
  removeFromWishlist(userId: string, productId: string): Promise<void>;

  /** Admin */
  listCustomers(): Promise<CustomerSummary[]>;
}

export interface SettingsRepository {
  get(): Promise<StoreSettings>;
  /** Admin */
  save(settings: Omit<StoreSettings, "catalogVersion">): Promise<StoreSettings>;
}

export interface Repositories {
  settings: SettingsRepository;
  products: ProductRepository;
  orders: OrderRepository;
  discounts: DiscountRepository;
  customers: CustomerRepository;
}

export type RepositoryErrorCode =
  | "not-found"
  | "conflict"
  | "forbidden"
  | "invalid"
  | "network"
  | "unknown";

export class RepositoryError extends Error {
  constructor(
    public readonly code: RepositoryErrorCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = "RepositoryError";
  }
}
