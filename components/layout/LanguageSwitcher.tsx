"use client";

import { Globe } from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { cn } from "@/lib/utils/cn";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { t, locale, setLocale } = useTranslation();
  const next = locale === "ar" ? "en" : "ar";
  return (
    <button
      type="button"
      onClick={() => setLocale(next)}
      aria-label={t("common.switchToLabel")}
      lang={next}
      className={cn(
        "flex h-11 items-center gap-2 px-2 text-xs uppercase tracking-label text-current transition-opacity hover:opacity-70",
        className,
      )}
    >
      <Globe className="h-4 w-4" strokeWidth={1.5} aria-hidden />
      <span className={next === "ar" ? "font-sans normal-case tracking-normal" : ""}>{t("common.switchTo")}</span>
    </button>
  );
}
