/**
 * ZAZA SHOP store configuration.
 * Everything a store owner is likely to change lives here.
 */

export const STORE_CONFIG = {
  name: "ZAZA SHOP",
  /** Public site URL, used for canonical / Open Graph URLs. */
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",

  /**
   * WhatsApp number in international format, digits only (no "+", no spaces).
   * This is the ONLY place the number is defined; every wa.me link imports it.
   */
  whatsappNumber: "212646104559",

  /**
   * SHA-256 hex digest of the admin PIN. Default PIN: 2580
   * Generate a new one with:  echo -n "YOUR_PIN" | sha256sum
   *
   * SECURITY WARNING: a PIN checked in the browser is NOT real security.
   * Anyone can read this bundle, bypass the gate in DevTools, or edit
   * LocalStorage directly. It only keeps casual visitors out of /admin.
   * Before taking the store public, move admin auth to Supabase Auth
   * (or another server-side identity provider) and enforce access with
   * Row Level Security on the database.
   */
  adminPinHash: "ed946f65d2c785d90e827c5ffd879ce3b49c68d4c88013074176a7e73bc58bcf",
  adminSessionMs: 2 * 60 * 60 * 1000,
  adminMaxAttempts: 5,
  adminLockoutMs: 60 * 1000,

  currency: "MAD",
  defaultLocale: "en" as const,
  /** Total stock at or below which the card shows "Only X left". */
  lowStockThreshold: 3,
  /** Size stock at or below which the admin dashboard raises an alert. */
  adminLowStockThreshold: 2,
  /** LocalStorage budget (bytes) used for the "storage near full" warning. */
  storageBudgetBytes: 5 * 1024 * 1024,
  storageWarnRatio: 0.8,
} as const;

export const LOCALE_COOKIE = "zaza-locale";
