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

  currency: "MAD",
  defaultLocale: "en" as const,
  /** Total stock at or below which the card shows "Only X left". */
  lowStockThreshold: 3,
  /** Size stock at or below which the admin dashboard raises an alert. */
  adminLowStockThreshold: 2,
} as const;

export const LOCALE_COOKIE = "zaza-locale";
