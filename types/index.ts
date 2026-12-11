export type Locale = "en" | "ar";

export interface LocalizedText {
  en: string;
  ar: string;
}

export const SIZES = ["S", "M", "L", "XL"] as const;
export type Size = (typeof SIZES)[number];

export const CATEGORIES = ["tops", "bottoms", "outerwear", "accessories"] as const;
export type Category = (typeof CATEGORIES)[number];

/** Stock count per size. A size with 0 is sold out. */
export type StockBySize = Record<Size, number>;

export interface Product {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  fabric: LocalizedText;
  fit: LocalizedText;
  care: LocalizedText;
  category: Category;
  /** Integer amount in MAD. */
  price: number;
  /** Integer amount in MAD, shown struck through when greater than price. */
  compareAtPrice?: number;
  /** At least two image URLs (remote https or data:image/webp;base64). */
  images: string[];
  stock: StockBySize;
  isActive: boolean;
  isFeatured: boolean;
  /** ISO 8601 */
  createdAt: string;
}

/** A purchasable product + size combination. */
export interface Variant {
  productId: string;
  size: Size;
  stock: number;
}

export interface CartItem {
  productId: string;
  size: Size;
  quantity: number;
  /** ISO 8601, used for stable ordering in the drawer. */
  addedAt: string;
}

export const ORDER_STATUSES = ["pending", "confirmed", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Immutable snapshot of a cart line at the moment the order was placed. */
export interface OrderItem {
  productId: string;
  slug: string;
  name: LocalizedText;
  image: string;
  size: Size;
  /** Integer unit price in MAD at the time of purchase. */
  price: number;
  quantity: number;
}

export interface Customer {
  fullName: string;
  /** Normalised to +212XXXXXXXXX */
  phone: string;
  city: string;
  address: string;
  notes: string;
}

export interface Order {
  /** Format ZZ-YYMMDD-XXXX */
  id: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  discountCode?: string;
  customer: Customer;
  status: OrderStatus;
  /** Language the customer used when ordering (drives the WhatsApp message). */
  locale: Locale;
  paymentMethod: "cod";
  createdAt: string;
  updatedAt: string;
}

export type DiscountType = "percent" | "fixed";

export interface DiscountCode {
  code: string;
  type: DiscountType;
  /** Percent (1-100) or fixed MAD amount. */
  value: number;
  minOrder?: number;
  isActive: boolean;
  usageCount: number;
  createdAt: string;
}

export interface StockLine {
  productId: string;
  size: Size;
  quantity: number;
}

export type StockIssueReason = "unavailable" | "insufficient";

export interface StockIssue extends StockLine {
  reason: StockIssueReason;
  /** Units actually available right now. */
  available: number;
}

export type StockReservation = { ok: true } | { ok: false; issues: StockIssue[] };

export interface StoreBackup {
  version: 1;
  exportedAt: string;
  products: Product[];
  orders: Order[];
  discounts: DiscountCode[];
}
