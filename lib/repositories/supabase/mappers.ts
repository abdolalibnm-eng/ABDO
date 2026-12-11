import type { Database, Json } from "@/lib/supabase/database.types";
import {
  CATEGORIES,
  ORDER_STATUSES,
  SIZES,
  type Address,
  type Category,
  type DiscountCode,
  type Locale,
  type LocalizedText,
  type Order,
  type OrderStatus,
  type Product,
  type Profile,
  type PriceChange,
  type Size,
  type StoreSettings,
} from "@/types";

type Tables = Database["public"]["Tables"];
export type ProductRow = Tables["products"]["Row"];
export type ProductImageRow = Pick<Tables["product_images"]["Row"], "url" | "position">;
export type OrderRow = Tables["orders"]["Row"];
export type OrderItemRow = Tables["order_items"]["Row"];
export type DiscountRow = Tables["discount_codes"]["Row"];
export type ProfileRow = Tables["profiles"]["Row"];
export type AddressRow = Tables["addresses"]["Row"];
export type SettingsRow = Tables["store_settings"]["Row"];
export type PriceHistoryRow = Tables["product_price_history"]["Row"];

export const PRODUCT_SELECT = "*, product_images(url, position)" as const;
export const ORDER_SELECT = "*, order_items(*)" as const;

const text = (value: Json | null | undefined): LocalizedText => {
  const v = (value ?? {}) as Partial<LocalizedText>;
  return { en: v.en ?? "", ar: v.ar ?? "" };
};

const asCategory = (v: string): Category =>
  (CATEGORIES as readonly string[]).includes(v) ? (v as Category) : "tops";
const asSize = (v: string): Size => ((SIZES as readonly string[]).includes(v) ? (v as Size) : "M");
const asStatus = (v: string): OrderStatus =>
  (ORDER_STATUSES as readonly string[]).includes(v) ? (v as OrderStatus) : "pending";
const asLocale = (v: string): Locale => (v === "ar" ? "ar" : "en");

export function toProduct(row: ProductRow & { product_images?: ProductImageRow[] | null }): Product {
  const images = [...(row.product_images ?? [])].sort((a, b) => a.position - b.position).map((i) => i.url);
  return {
    id: row.id,
    slug: row.slug,
    name: text(row.name),
    description: text(row.description),
    fabric: text(row.fabric),
    fit: text(row.fit),
    care: text(row.care),
    category: asCategory(row.category),
    price: row.price,
    compareAtPrice: row.compare_at_price ?? undefined,
    images,
    stock: { S: row.stock_s, M: row.stock_m, L: row.stock_l, XL: row.stock_xl },
    isActive: row.is_active,
    isFeatured: row.is_featured,
    createdAt: row.created_at,
  };
}

export function toOrder(row: OrderRow & { order_items?: OrderItemRow[] | null }): Order {
  const items = [...(row.order_items ?? [])].sort((a, b) => a.id - b.id);
  return {
    id: row.id,
    items: items.map((i) => ({
      productId: i.product_id ?? "",
      slug: i.product_slug,
      name: text(i.product_name),
      image: i.image_url,
      size: asSize(i.size),
      price: i.unit_price,
      quantity: i.quantity,
    })),
    subtotal: row.subtotal,
    discount: row.discount,
    deliveryFee: row.delivery_fee ?? 0,
    total: row.total,
    discountCode: row.discount_code ?? undefined,
    customer: {
      fullName: row.customer_name,
      phone: row.customer_phone,
      email: row.customer_email,
      city: row.city,
      address: row.address,
      notes: row.notes,
    },
    status: asStatus(row.status),
    locale: asLocale(row.locale),
    paymentMethod: "cod",
    userId: row.user_id,
    accessToken: row.access_token,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toDiscount(row: Pick<DiscountRow, "code" | "type" | "value" | "min_order" | "is_active"> & Partial<DiscountRow>): DiscountCode {
  return {
    code: row.code,
    type: row.type === "fixed" ? "fixed" : "percent",
    value: row.value,
    minOrder: row.min_order ?? undefined,
    isActive: row.is_active,
    usageCount: row.usage_count ?? 0,
    createdAt: row.created_at ?? new Date(0).toISOString(),
  };
}

export function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    fullName: row.full_name,
    phone: row.phone,
    email: row.email,
    role: row.role === "admin" ? "admin" : "customer",
    createdAt: row.created_at,
  };
}

export function toAddress(row: AddressRow): Address {
  return {
    id: row.id,
    label: row.label,
    city: row.city,
    neighborhood: row.neighborhood,
    street: row.street,
    building: row.building,
    landmark: row.landmark,
    deliveryNotes: row.delivery_notes,
    isDefault: row.is_default,
    createdAt: row.created_at,
  };
}

export function toSettings(row: SettingsRow): StoreSettings {
  return {
    whatsappNumber: row.whatsapp_number,
    announcement: text(row.announcement),
    deliveryFee: row.delivery_fee,
    freeDeliveryThreshold: row.free_delivery_threshold,
    catalogVersion: row.catalog_version,
  };
}

export function toPriceChange(row: PriceHistoryRow): PriceChange {
  return {
    id: row.id,
    productId: row.product_id,
    oldPrice: row.old_price,
    newPrice: row.new_price,
    oldCompareAtPrice: row.old_compare_at_price,
    newCompareAtPrice: row.new_compare_at_price,
    changedAt: row.changed_at,
  };
}
