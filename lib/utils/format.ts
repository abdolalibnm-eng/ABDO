import type { Locale } from "@/types";
import { STORE_CONFIG } from "@/lib/config";

const numberFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

const currencySymbolCache = new Map<Locale, string>();

/** Currency label taken from Intl: "MAD" in English, "د.م." in Arabic. */
function currencyLabel(locale: Locale): string {
  const cached = currencySymbolCache.get(locale);
  if (cached) return cached;
  const formatter = new Intl.NumberFormat(locale === "ar" ? "ar-MA" : "en-US", {
    style: "currency",
    currency: STORE_CONFIG.currency,
    currencyDisplay: locale === "ar" ? "symbol" : "code",
  });
  const part = formatter.formatToParts(0).find((p) => p.type === "currency");
  const label = part?.value ?? STORE_CONFIG.currency;
  currencySymbolCache.set(locale, label);
  return label;
}

/**
 * Formats an integer MAD amount: "1,349 MAD" / "1,349 د.م."
 * The number always comes first so it reads naturally in both directions.
 */
export function formatPrice(amount: number, locale: Locale): string {
  return `${numberFormatter.format(Math.round(amount))} ${currencyLabel(locale)}`;
}

export function formatDate(iso: string, locale: Locale, withTime = false): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(iso));
}

/** "+212612345678" -> "+212 6 12 34 56 78" */
export function formatPhone(phone: string): string {
  const m = phone.match(/^\+212(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/);
  if (!m) return phone;
  return `+212 ${m[1]} ${m[2]} ${m[3]} ${m[4]} ${m[5]}`;
}
