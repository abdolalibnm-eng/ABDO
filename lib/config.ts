/**
 * ZAZA SHOP store configuration.
 * Everything a store owner is likely to change lives here.
 */

export const STORE_CONFIG = {
  name: "ZAZA SHOP",
  /** Public site URL, used for canonical / Open Graph URLs. */
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",

  /**
   * Fallback WhatsApp number (international format, digits only), used only
   * until the store settings load. The live number is edited by the owner in
   * /zaza-control/settings and stored in the store_settings table.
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
