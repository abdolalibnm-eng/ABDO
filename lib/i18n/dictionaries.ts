import en from "@/locales/en.json";
import arJson from "@/locales/ar.json";
import type { Locale } from "@/types";

export type Dictionary = typeof en;

// Typed assignment: the build fails if ar.json is missing a key that en.json has.
const ar: Dictionary = arJson;

export const dictionaries: Record<Locale, Dictionary> = { en, ar };

type Join<K extends string, P extends string> = `${K}.${P}`;

/** Union of every dot-path to a string leaf, e.g. "cart.title". */
export type TranslationKey<T = Dictionary> = {
  [K in keyof T & string]: T[K] extends string
    ? K
    : T[K] extends Record<string, unknown>
      ? Join<K, TranslationKey<T[K]>>
      : never;
}[keyof T & string];

export type TranslationVars = Record<string, string | number>;

export function translate(
  dict: Dictionary,
  key: TranslationKey,
  vars?: TranslationVars,
): string {
  let node: unknown = dict;
  for (const part of key.split(".")) {
    node = (node as Record<string, unknown> | undefined)?.[part];
  }
  if (typeof node !== "string") return key;
  if (!vars) return node;
  return node.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "ar";
}

export function dirFor(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}
