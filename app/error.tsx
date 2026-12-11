"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "@/lib/i18n/useTranslation";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useTranslation();
  return (
    <main id="main" className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <AlertTriangle className="h-8 w-8 text-danger" strokeWidth={1} aria-hidden />
      <h1 className="text-xs uppercase tracking-label text-fg">{t("error.title")}</h1>
      <p className="text-sm text-muted">{t("error.body")}</p>
      <Button onClick={reset}>{t("error.retry")}</Button>
    </main>
  );
}
