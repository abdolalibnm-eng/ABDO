import "server-only";
import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE, STORE_CONFIG } from "@/lib/config";
import type { Locale } from "@/types";
import { dictionaries, isLocale, translate, type TranslationKey } from "./dictionaries";

/** Locale from the cookie, falling back to Accept-Language, then the default. */
export async function getServerLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const fromCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;
  const headerStore = await headers();
  const accept = headerStore.get("accept-language")?.toLowerCase() ?? "";
  if (accept.startsWith("ar")) return "ar";
  return STORE_CONFIG.defaultLocale;
}

export async function getServerT() {
  const locale = await getServerLocale();
  const dict = dictionaries[locale];
  return { locale, t: (key: TranslationKey) => translate(dict, key) };
}
