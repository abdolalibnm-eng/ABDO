"use client";

import { useTranslation } from "@/lib/i18n/useTranslation";
import { passwordStrength } from "@/lib/services/auth";
import { cn } from "@/lib/utils/cn";

/** Four-segment strength meter. Colour stays within the palette: muted → accent → fg. */
export function PasswordStrength({ password, id }: { password: string; id?: string }) {
  const { t } = useTranslation();
  const score = passwordStrength(password);
  if (!password) return null;
  const tone = score <= 1 ? "bg-danger" : score === 2 ? "bg-accent" : "bg-fg";
  return (
    <div id={id} className="flex flex-col gap-1.5" aria-live="polite">
      <div className="grid grid-cols-4 gap-1" aria-hidden>
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={cn("h-0.5 transition-colors duration-200 ease-out", step <= score ? tone : "bg-line-strong")}
          />
        ))}
      </div>
      <p className="text-xs text-muted">
        {t("auth.strength.label", { level: t(`auth.strength.${score}`) })}
      </p>
    </div>
  );
}
