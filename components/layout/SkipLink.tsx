"use client";

import { useTranslation } from "@/lib/i18n/useTranslation";

export function SkipLink() {
  const { t } = useTranslation();
  return (
    <a
      href="#main"
      className="sr-only z-[80] bg-fg px-4 py-3 text-xs uppercase tracking-label text-bg focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
    >
      {t("common.skipToContent")}
    </a>
  );
}
