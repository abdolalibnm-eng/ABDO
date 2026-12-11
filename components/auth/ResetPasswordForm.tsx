"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Field, describedBy } from "@/components/ui/Field";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Skeleton } from "@/components/ui/Skeleton";
import { useZodForm } from "@/lib/hooks/useZodForm";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { updatePassword } from "@/lib/services/auth";
import { useAuthStore } from "@/lib/store/authStore";
import { toast } from "@/lib/store/toastStore";
import { resetPasswordSchema, type ResetPasswordField } from "@/lib/utils/validation";
import { AuthCard } from "./AuthCard";
import { PasswordStrength } from "./PasswordStrength";

/** Reached from the reset email (via /auth/callback, which signs the user in) or from the account page. */
export function ResetPasswordForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const status = useAuthStore((s) => s.status);
  const form = useZodForm(resetPasswordSchema, { password: "", confirm: "" });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<TranslationKey | null>(null);

  if (status === "loading") {
    return (
      <AuthCard title={t("auth.reset.title")}>
        <Skeleton className="h-40 w-full" />
      </AuthCard>
    );
  }

  if (status === "guest") {
    return (
      <AuthCard title={t("auth.reset.title")}>
        <div className="flex flex-col gap-6">
          <p role="alert" className="text-sm text-muted">
            {t("auth.reset.invalidLink")}
          </p>
          <Link href="/forgot-password" className={buttonClasses("primary", "md", "w-full")}>
            {t("auth.reset.requestNew")}
          </Link>
        </div>
      </AuthCard>
    );
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);
    const data = form.validate();
    if (!data) return;
    setSubmitting(true);
    const result = await updatePassword(data.password);
    setSubmitting(false);
    if (!result.ok) return setFormError(result.error);
    toast(t("auth.reset.done"), { variant: "success" });
    router.replace("/account");
  };

  const err = (f: ResetPasswordField) => (form.errorKey(f) ? t(form.errorKey(f)!) : undefined);
  return (
    <AuthCard title={t("auth.reset.title")}>
      <form ref={form.formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <Field id="password" label={t("auth.reset.password")} error={err("password")} hint={t("auth.register.passwordHint")}>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            showLabel={t("auth.showPassword")}
            hideLabel={t("auth.hidePassword")}
            value={form.values.password}
            onChange={(e) => form.setField("password", e.target.value)}
            onBlur={() => form.onBlur("password")}
            invalid={!!err("password")}
            aria-describedby={describedBy("password", err("password"), t("auth.register.passwordHint"))}
          />
          <PasswordStrength password={form.values.password} />
        </Field>
        <Field id="confirm" label={t("auth.reset.confirm")} error={err("confirm")}>
          <PasswordInput
            id="confirm"
            name="confirm"
            autoComplete="new-password"
            showLabel={t("auth.showPassword")}
            hideLabel={t("auth.hidePassword")}
            value={form.values.confirm}
            onChange={(e) => form.setField("confirm", e.target.value)}
            onBlur={() => form.onBlur("confirm")}
            invalid={!!err("confirm")}
            aria-describedby={describedBy("confirm", err("confirm"))}
          />
        </Field>
        {formError && (
          <p role="alert" className="text-sm text-danger">
            {t(formError)}
          </p>
        )}
        <Button type="submit" size="lg" fullWidth disabled={submitting} aria-busy={submitting}>
          {submitting ? t("auth.reset.submitting") : t("auth.reset.submit")}
        </Button>
      </form>
    </AuthCard>
  );
}
