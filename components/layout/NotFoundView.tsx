"use client";

import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { Wordmark } from "./Wordmark";

export function NotFoundView() {
  const { t } = useTranslation();
  return (
    <main id="main" className="flex min-h-screen flex-col items-center justify-center gap-8 px-6 text-center">
      <Wordmark />
      <p className="text-display font-semibold text-fg">404</p>
      <div className="flex flex-col gap-2">
        <h1 className="text-xs uppercase tracking-label text-fg">{t("notFound.title")}</h1>
        <p className="max-w-sm text-sm text-muted">{t("notFound.body")}</p>
      </div>
      <Link href="/" className={buttonClasses("primary")}>
        {t("notFound.cta")}
      </Link>
    </main>
  );
}
