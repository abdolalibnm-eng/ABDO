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

export const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"] as const;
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
  /** Optional for guests; lets them claim the order after creating an account. */
  email: string;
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
  /** Delivery fee charged on this order (0 when free). */
  deliveryFee: number;
  total: number;
  discountCode?: string;
  customer: Customer;
  status: OrderStatus;
  /** Language the customer used when ordering (drives the WhatsApp message). */
  locale: Locale;
  paymentMethod: "cod";
  /** Account that placed the order; null for guest orders. */
  userId: string | null;
  /** Secret for the guest receipt link (/order/<id>?t=<token>). Only visible to the buyer and admins. */
  accessToken?: string;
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

/* ------------------------------------------------------------------ */
/* Accounts                                                            */
/* ------------------------------------------------------------------ */

export type UserRole = "customer" | "admin";

export interface Profile {
  id: string;
  fullName: string;
  /** +212XXXXXXXXX or "" when not provided yet (e.g. Google sign-in). */
  phone: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface Address {
  id: string;
  /** Free label such as Home / Work. */
  label: string;
  city: string;
  neighborhood: string;
  street: string;
  building: string;
  landmark: string;
  /** Extra notes for the delivery person. */
  deliveryNotes: string;
  isDefault: boolean;
  createdAt: string;
}

export type AddressInput = Omit<Address, "id" | "createdAt"> & { id?: string };

/** Row of the admin Customers page. */
export interface CustomerSummary {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  role: UserRole;
  createdAt: string;
  orderCount: number;
  /** Confirmed + shipped + delivered totals, in MAD. */
  totalSpent: number;
  lastOrderAt: string | null;
}

/** Store-wide settings the owner edits in the admin (store_settings table). */
export interface StoreSettings {
  /** International format, digits only (e.g. 212646104559). */
  whatsappNumber: string;
  /** Announcement bar text; an empty string hides the bar for that language. */
  announcement: LocalizedText;
  /** Delivery fee in MAD (0 = always free). */
  deliveryFee: number;
  /** Orders at or above this amount (after discount) ship free; null = never. */
  freeDeliveryThreshold: number | null;
  /** Changes whenever the catalog changes (drives live storefront reloads). */
  catalogVersion: string;
}

export interface PriceChange {
  id: number;
  productId: string;
  oldPrice: number;
  newPrice: number;
  oldCompareAtPrice: number | null;
  newCompareAtPrice: number | null;
  changedAt: string;
}

export interface BulkPriceChange {
  id: string;
  price: number;
  compareAtPrice: number | null;
}

export type BulkProductAction = "sold_out" | "restock" | "hide" | "show";
