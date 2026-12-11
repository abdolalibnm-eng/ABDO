"use client";

import { useCallback } from "react";
import type { LocalizedText } from "@/types";
import { dictionaries, dirFor, translate, type TranslationKey, type TranslationVars } from "./dictionaries";
import { useLocale } from "./LocaleProvider";

export function useTranslation() {
  const { locale, setLocale } = useLocale();
  const dict = dictionaries[locale];

  const t = useCallback(
    (key: TranslationKey, vars?: TranslationVars) => translate(dict, key, vars),
    [dict],
  );

  /** Picks the active language from a bilingual field, falling back to the other one. */
  const l = useCallback(
    (text: LocalizedText) => text[locale] || text[locale === "ar" ? "en" : "ar"],
    [locale],
  );

  return { t, l, locale, setLocale, dir: dirFor(locale), isRtl: locale === "ar" };
}

export type TFunction = ReturnType<typeof useTranslation>["t"];
