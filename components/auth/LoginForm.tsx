"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, describedBy } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useZodForm } from "@/lib/hooks/useZodForm";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { resendVerification, safeNext, signIn } from "@/lib/services/auth";
import { useAuthStore } from "@/lib/store/authStore";
import { toast } from "@/lib/store/toastStore";
import { loginSchema } from "@/lib/utils/validation";
import { AuthCard, AuthDivider } from "./AuthCard";
import { GoogleButton } from "./GoogleButton";

export function LoginForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const user = useAuthStore((s) => s.user);
  const form = useZodForm(loginSchema, { email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<TranslationKey | null>(null);

  // Already signed in (or just signed in): go where the customer was heading.
  useEffect(() => {
    if (user) router.replace(next);
  }, [user, next, router]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);
    const data = form.validate();
    if (!data) return;
    setSubmitting(true);
    const result = await signIn(data.email, data.password);
    setSubmitting(false);
    if (!result.ok) setFormError(result.error);
    // On success AuthSync updates the store and the effect above redirects.
  };

  const resend = async () => {
    const result = await resendVerification(form.values.email);
    toast(result.ok ? t("auth.login.resent") : t(result.error), { variant: result.ok ? "success" : "error" });
  };

  const err = (f: "email" | "password") => (form.errorKey(f) ? t(form.errorKey(f)!) : undefined);
  const registerHref = `/register${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <AuthCard
      title={t("auth.login.title")}
      subtitle={t("auth.login.subtitle")}
      footer={
        <p>
          {t("auth.login.noAccount")}{" "}
          <Link href={registerHref} className="link-underline text-fg">
            {t("auth.login.createAccount")}
          </Link>
        </p>
      }
    >
      <div className="flex flex-col gap-6">
        <GoogleButton next={next} />
        <AuthDivider label={t("auth.or")} />
        <form ref={form.formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
          <Field id="email" label={t("auth.email")} error={err("email")}>
            <Input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              dir="ltr"
              placeholder={t("auth.emailPlaceholder")}
              value={form.values.email}
              onChange={(e) => form.setField("email", e.target.value)}
              onBlur={() => form.onBlur("email")}
              invalid={!!err("email")}
              aria-describedby={describedBy("email", err("email"))}
              className="rtl:text-right"
            />
          </Field>
          <Field id="password" label={t("auth.password")} error={err("password")}>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="current-password"
              showLabel={t("auth.showPassword")}
              hideLabel={t("auth.hidePassword")}
              value={form.values.password}
              onChange={(e) => form.setField("password", e.target.value)}
              onBlur={() => form.onBlur("password")}
              invalid={!!err("password")}
              aria-describedby={describedBy("password", err("password"))}
            />
          </Field>
          <div className="-mt-2 flex justify-end">
            <Link href="/forgot-password" className="link-underline text-xs text-muted hover:text-fg">
              {t("auth.login.forgot")}
            </Link>
          </div>
          {formError && (
            <div role="alert" className="flex flex-col gap-2 text-sm text-danger">
              <p>{t(formError)}</p>
              {formError === "auth.errors.emailNotConfirmed" && (
                <button type="button" onClick={() => void resend()} className="link-underline self-start text-xs text-fg">
                  {t("auth.login.resend")}
                </button>
              )}
            </div>
          )}
          <Button type="submit" size="lg" fullWidth disabled={submitting} aria-busy={submitting}>
            {submitting ? t("auth.login.submitting") : t("auth.login.submit")}
          </Button>
        </form>
      </div>
    </AuthCard>
  );
}
