import { z } from "zod";
import { CATEGORIES, ORDER_STATUSES, SIZES } from "@/types";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { MOROCCAN_CITIES, OTHER_CITY } from "@/data/cities";
import { isValidMoroccanPhone } from "./phone";

/**
 * Every error message is a translation key, so the UI can render it in the
 * active language: t(issue.message as TranslationKey).
 */
const msg = (key: TranslationKey) => ({ message: key });

/* ------------------------------------------------------------------ */
/* Checkout                                                            */
/* ------------------------------------------------------------------ */

const CITY_VALUES = [...MOROCCAN_CITIES, OTHER_CITY] as const;

export const checkoutSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, msg("validation.fullNameRequired"))
      .min(3, msg("validation.fullNameShort"))
      .max(80, msg("validation.fullNameShort")),
    phone: z
      .string()
      .trim()
      .min(1, msg("validation.phoneRequired"))
      .refine(isValidMoroccanPhone, msg("validation.phoneInvalid")),
    city: z.string().refine((v) => (CITY_VALUES as readonly string[]).includes(v), msg("validation.cityRequired")),
    otherCity: z.string().trim().max(60).optional(),
    address: z
      .string()
      .trim()
      .min(1, msg("validation.addressRequired"))
      .min(8, msg("validation.addressShort"))
      .max(250, msg("validation.addressShort")),
    notes: z.string().trim().max(500, msg("validation.notesLong")).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.city === OTHER_CITY && !data.otherCity) {
      ctx.addIssue({ code: "custom", path: ["otherCity"], message: "validation.otherCityRequired" });
    }
  });

export type CheckoutFormValues = z.input<typeof checkoutSchema>;
export type CheckoutField = keyof CheckoutFormValues;
export type FieldErrors<F extends string> = Partial<Record<F, TranslationKey>>;

/** Flattens zod issues to { field: firstErrorKey }. */
export function toFieldErrors<F extends string>(error: z.ZodError): FieldErrors<F> {
  const out: Partial<Record<string, TranslationKey>> = {};
  for (const issue of error.issues) {
    const field = issue.path.join(".");
    if (!out[field]) out[field] = issue.message as TranslationKey;
  }
  return out as FieldErrors<F>;
}

/* ------------------------------------------------------------------ */
/* Admin: product                                                      */
/* ------------------------------------------------------------------ */

const localized = (requiredKey: TranslationKey) =>
  z.object({
    en: z.string().trim().min(1, msg(requiredKey)),
    ar: z.string().trim().min(1, msg(requiredKey)),
  });

const stockValue = z
  .number({ message: "validation.positiveInteger" })
  .int(msg("validation.positiveInteger"))
  .min(0, msg("validation.positiveInteger"));

export const stockSchema = z.object({ S: stockValue, M: stockValue, L: stockValue, XL: stockValue });

export const productFormSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(1, msg("validation.required"))
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, msg("validation.slugInvalid")),
    name: localized("validation.required"),
    description: localized("validation.required"),
    fabric: localized("validation.required"),
    fit: localized("validation.required"),
    care: localized("validation.required"),
    category: z.enum(CATEGORIES),
    price: z
      .number({ message: "validation.pricePositive" })
      .int(msg("validation.positiveInteger"))
      .positive(msg("validation.pricePositive")),
    compareAtPrice: z.number().int(msg("validation.positiveInteger")).positive().optional(),
    images: z.array(z.string().min(1)).min(2, msg("validation.minImages")),
    stock: stockSchema,
    isActive: z.boolean(),
    isFeatured: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.compareAtPrice !== undefined && data.compareAtPrice <= data.price) {
      ctx.addIssue({ code: "custom", path: ["compareAtPrice"], message: "validation.compareAtHigher" });
    }
  });

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const imageUrlSchema = z
  .string()
  .trim()
  .url(msg("validation.urlInvalid"))
  .refine((v) => v.startsWith("https://"), msg("validation.urlInvalid"));

/* ------------------------------------------------------------------ */
/* Admin: discount code                                                */
/* ------------------------------------------------------------------ */

export const discountFormSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{3,20}$/, msg("validation.codeInvalid")),
    type: z.enum(["percent", "fixed"]),
    value: z.number({ message: "validation.valuePositive" }).int().positive(msg("validation.valuePositive")),
    minOrder: z.number().int().positive().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type === "percent" && data.value > 100) {
      ctx.addIssue({ code: "custom", path: ["value"], message: "validation.percentRange" });
    }
  });

export type DiscountFormValues = z.infer<typeof discountFormSchema>;

/* ------------------------------------------------------------------ */
/* Backup import                                                       */
/* ------------------------------------------------------------------ */

const localizedLoose = z.object({ en: z.string(), ar: z.string() });

const productSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: localizedLoose,
  description: localizedLoose,
  fabric: localizedLoose,
  fit: localizedLoose,
  care: localizedLoose,
  category: z.enum(CATEGORIES),
  price: z.number(),
  compareAtPrice: z.number().optional(),
  images: z.array(z.string()),
  stock: stockSchema,
  isActive: z.boolean(),
  isFeatured: z.boolean(),
  createdAt: z.string(),
});

const orderSchema = z.object({
  id: z.string(),
  items: z.array(
    z.object({
      productId: z.string(),
      slug: z.string(),
      name: localizedLoose,
      image: z.string(),
      size: z.enum(SIZES),
      price: z.number(),
      quantity: z.number(),
    }),
  ),
  subtotal: z.number(),
  discount: z.number(),
  total: z.number(),
  discountCode: z.string().optional(),
  customer: z.object({
    fullName: z.string(),
    phone: z.string(),
    city: z.string(),
    address: z.string(),
    notes: z.string(),
  }),
  status: z.enum(ORDER_STATUSES),
  locale: z.enum(["en", "ar"]),
  paymentMethod: z.literal("cod"),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const discountSchema = z.object({
  code: z.string(),
  type: z.enum(["percent", "fixed"]),
  value: z.number(),
  minOrder: z.number().optional(),
  isActive: z.boolean(),
  usageCount: z.number(),
  createdAt: z.string(),
});

export const backupSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string(),
  products: z.array(productSchema),
  orders: z.array(orderSchema),
  discounts: z.array(discountSchema),
});
