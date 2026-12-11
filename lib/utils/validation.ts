import { z } from "zod";
import { CATEGORIES } from "@/types";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { MOROCCAN_CITIES, OTHER_CITY } from "@/data/cities";
import { isValidMoroccanPhone } from "./phone";

/**
 * Every error message is a translation key, so the UI can render it in the
 * active language: t(issue.message as TranslationKey).
 */
const msg = (key: TranslationKey) => ({ message: key });

/* ------------------------------------------------------------------ */
/* Shared fields                                                       */
/* ------------------------------------------------------------------ */

const CITY_VALUES = [...MOROCCAN_CITIES, OTHER_CITY] as const;

const fullNameField = z
  .string()
  .trim()
  .min(1, msg("validation.fullNameRequired"))
  .min(3, msg("validation.fullNameShort"))
  .max(80, msg("validation.fullNameShort"));

const phoneField = z
  .string()
  .trim()
  .min(1, msg("validation.phoneRequired"))
  .refine(isValidMoroccanPhone, msg("validation.phoneInvalid"));

const emailField = z
  .string()
  .trim()
  .min(1, msg("validation.emailRequired"))
  .pipe(z.email(msg("validation.emailInvalid")));

const passwordField = z.string().min(8, msg("validation.passwordShort")).max(72, msg("validation.passwordShort"));

/** Structured delivery address (saved addresses and checkout). */
const addressShape = {
  label: z.string().trim().max(40, msg("validation.labelLong")).optional(),
  city: z.string().refine((v) => (CITY_VALUES as readonly string[]).includes(v), msg("validation.cityRequired")),
  otherCity: z.string().trim().max(60).optional(),
  neighborhood: z.string().trim().max(80).optional(),
  street: z
    .string()
    .trim()
    .min(1, msg("validation.streetRequired"))
    .min(5, msg("validation.addressShort"))
    .max(200, msg("validation.addressShort")),
  building: z.string().trim().max(80).optional(),
  landmark: z.string().trim().max(120).optional(),
  deliveryNotes: z.string().trim().max(300, msg("validation.notesLong")).optional(),
};

function requireOtherCity(data: { city: string; otherCity?: string }, ctx: z.RefinementCtx) {
  if (data.city === OTHER_CITY && !data.otherCity) {
    ctx.addIssue({ code: "custom", path: ["otherCity"], message: "validation.otherCityRequired" });
  }
}

export const addressSchema = z.object(addressShape).superRefine(requireOtherCity);
export type AddressFormValues = z.input<typeof addressSchema>;
export type AddressField = keyof AddressFormValues;

/** Joins structured address parts into the one-line address stored on orders. */
export function formatAddressLine(a: { street: string; building?: string; neighborhood?: string; landmark?: string }): string {
  return [a.street, a.building, a.neighborhood, a.landmark]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(", ");
}

/* ------------------------------------------------------------------ */
/* Checkout                                                            */
/* ------------------------------------------------------------------ */

/**
 * Contact + (optional) new address. When a signed-in customer picks a saved
 * address, only the contact part is validated (see CheckoutView).
 */
export const checkoutContactSchema = z
  .object({
    fullName: fullNameField,
    phone: phoneField,
    email: z.string().trim().max(254).optional(),
    createAccount: z.boolean().optional(),
    password: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const email = data.email ?? "";
    if (email && !z.email().safeParse(email).success) {
      ctx.addIssue({ code: "custom", path: ["email"], message: "validation.emailInvalid" });
    }
    if (data.createAccount) {
      if (!email) ctx.addIssue({ code: "custom", path: ["email"], message: "validation.emailRequired" });
      if ((data.password ?? "").length < 8) {
        ctx.addIssue({ code: "custom", path: ["password"], message: "validation.passwordShort" });
      }
    }
  });

export const checkoutSchema = z
  .object({ ...addressShape })
  .and(checkoutContactSchema)
  .superRefine((data, ctx) => requireOtherCity(data, ctx));

export type CheckoutFormValues = z.input<typeof checkoutSchema>;
export type CheckoutField = keyof CheckoutFormValues;

/* ------------------------------------------------------------------ */
/* Auth & account                                                      */
/* ------------------------------------------------------------------ */

export const loginSchema = z.object({ email: emailField, password: z.string().min(1, msg("validation.required")) });
export type LoginField = keyof z.input<typeof loginSchema>;

export const registerSchema = z.object({
  fullName: fullNameField,
  phone: phoneField,
  email: emailField,
  password: passwordField,
});
export type RegisterValues = z.input<typeof registerSchema>;
export type RegisterField = keyof RegisterValues;

export const emailOnlySchema = z.object({ email: emailField });

export const resetPasswordSchema = z
  .object({ password: passwordField, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "validation.passwordMismatch" });
export type ResetPasswordField = keyof z.input<typeof resetPasswordSchema>;

/** Phone is optional on the profile (Google sign-ups start without one) but must be valid when set. */
export const profileSchema = z.object({
  fullName: fullNameField,
  phone: z
    .string()
    .trim()
    .refine((v) => v === "" || isValidMoroccanPhone(v), msg("validation.phoneInvalid")),
  email: emailField,
});
export type ProfileField = keyof z.input<typeof profileSchema>;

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
/* Owner settings                                                      */
/* ------------------------------------------------------------------ */

/**
 * Store WhatsApp number in wa.me format (digits only, 212…). Accepts what an
 * owner is likely to type: 0646104559, +212 6 46 10 45 59, 00212646104559.
 */
export function normalizeStoreWhatsApp(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (/^0[5-7]\d{8}$/.test(digits)) digits = `212${digits.slice(1)}`;
  return digits;
}

const wholeMad = (max: number) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, msg("validation.wholeNumber"))
    .transform(Number)
    .pipe(z.number().int().min(0).max(max, msg("validation.wholeNumber")));

export const storeSettingsSchema = z.object({
  whatsappNumber: z
    .string()
    .transform(normalizeStoreWhatsApp)
    .pipe(z.string().regex(/^212[5-7]\d{8}$/, msg("validation.whatsappInvalid"))),
  announcementEn: z.string().trim().max(160, msg("validation.announcementLong")),
  announcementAr: z.string().trim().max(160, msg("validation.announcementLong")),
  deliveryFee: wholeMad(10000),
  freeDeliveryThreshold: z
    .string()
    .trim()
    .refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) > 0), msg("validation.wholeNumber"))
    .transform((v) => (v === "" ? null : Number(v))),
});
export type StoreSettingsField = keyof z.input<typeof storeSettingsSchema>;

export const changePasswordSchema = z
  .object({ current: z.string().min(1, msg("validation.passwordRequired")), password: passwordField, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "validation.passwordMismatch" })
  .refine((d) => d.password !== d.current, { path: ["password"], message: "auth.errors.samePassword" });
export type ChangePasswordField = keyof z.input<typeof changePasswordSchema>;
