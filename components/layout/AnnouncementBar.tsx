"use client";

import { useEffect } from "react";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useStoreSettingsStore } from "@/lib/store/storeSettingsStore";

const BAR_HEIGHT = "2rem";

/**
 * Owner-editable message at the top of the fixed header (Admin → Settings).
 * Hidden when the text for the current language is empty. While visible it sets
 * --announce-h so the header height and every page's top offset grow with it.
 */
export function AnnouncementBar() {
  const { t, locale } = useTranslation();
  const text = useStoreSettingsStore((s) => s.settings.announcement[locale].trim());

  useEffect(() => {
    const root = document.documentElement;
    if (text) root.style.setProperty("--announce-h", BAR_HEIGHT);
    else root.style.removeProperty("--announce-h");
    return () => {
      root.style.removeProperty("--announce-h");
    };
  }, [text]);

  if (!text) return null;
  return (
    <div role="region" aria-label={t("common.announcement")} className="flex h-8 items-center bg-fg px-4 text-bg">
      <p className="mx-auto truncate text-center text-2xs uppercase tracking-label" title={text}>
        {text}
      </p>
    </div>
  );
}
