/** Accepts 06/07 XX XX XX XX, +2126..., 002126... with spaces, dots or dashes. */
const MOROCCAN_MOBILE = /^(?:(?:\+|00)212|0)([67]\d{8})$/;

export function cleanPhone(raw: string): string {
  return raw.replace(/[\s.\-()]/g, "");
}

export function isValidMoroccanPhone(raw: string): boolean {
  return MOROCCAN_MOBILE.test(cleanPhone(raw));
}

/** Normalises to +212XXXXXXXXX. Returns the cleaned input if invalid. */
export function normalizeMoroccanPhone(raw: string): string {
  const cleaned = cleanPhone(raw);
  const m = cleaned.match(MOROCCAN_MOBILE);
  return m ? `+212${m[1]}` : cleaned;
}

/** Digits-only international form used by wa.me links. */
export function toWhatsAppNumber(phone: string): string {
  return normalizeMoroccanPhone(phone).replace(/\D/g, "");
}
