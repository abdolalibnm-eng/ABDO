"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { safeNext } from "@/lib/services/auth";
import { getSupabase } from "@/lib/supabase/client";
import { AuthCard } from "./AuthCard";

/**
 * Landing page for email verification, password reset, email change and
 * Google sign-in. Exchanges the PKCE code for a session in the browser
 * (the verifier was stored in a cookie by @supabase/ssr), then continues.
 */
export function AuthCallback() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useSearchParams();
  const [failed, setFailed] = useState(false);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const next = safeNext(params.get("next"));
    const code = params.get("code");
    const error = params.get("error_description") ?? params.get("error");

    (async () => {
      if (error) return setFailed(true);
      const supabase = getSupabase();
      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          // The link may already have been used in this browser: continue if a session exists.
          const { data } = await supabase.auth.getSession();
          if (!data.session) return setFailed(true);
        }
      }
      router.replace(next);
    })();
  }, [params, router]);

  if (failed) {
    return (
      <AuthCard title={t("auth.callback.failed")}>
        <Link href="/login" className={buttonClasses("primary", "md", "w-full")}>
          {t("auth.callback.back")}
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t("auth.callback.working")}>
      <div aria-busy="true" className="flex flex-col gap-3">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    </AuthCard>
  );
}
