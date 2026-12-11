"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { signInWithGoogle } from "@/lib/services/auth";
import { toast } from "@/lib/store/toastStore";

/** "Continue with Google" (Supabase OAuth). The provider is enabled in the Supabase dashboard. */
export function GoogleButton({ next }: { next: string }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="secondary"
      fullWidth
      disabled={busy}
      aria-busy={busy}
      onClick={async () => {
        setBusy(true);
        const result = await signInWithGoogle(next);
        // On success the browser is redirected to Google, so only failures land here.
        if (!result.ok) {
          setBusy(false);
          toast(t(result.error), { variant: "error" });
        }
      }}
    >
      <span aria-hidden className="text-sm font-semibold">
        G
      </span>
      {t("auth.google")}
    </Button>
  );
}
