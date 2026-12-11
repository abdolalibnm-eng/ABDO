"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, describedBy } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { useZodForm } from "@/lib/hooks/useZodForm";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { requestPasswordReset } from "@/lib/services/auth";
import { emailOnlySchema } from "@/lib/utils/validation";
import { AuthCard } from "./AuthCard";

export function ForgotPasswordForm() {
  const { t } = useTranslation();
  const form = useZodForm(emailOnlySchema, { email: "" });
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [formError, setFormError] = useState<TranslationKey | null>(null);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);
    const data = form.validate();
    if (!data) return;
    setSubmitting(true);
    const result = await requestPasswordReset(data.email);
    setSubmitting(false);
    // Same answer whether or not the account exists, so emails cannot be probed.
    if (result.ok) setSentTo(data.email);
    else setFormError(result.error);
  };

  const back = (
    <Link href="/login" className="link-underline text-fg">
      {t("auth.forgot.back")}
    </Link>
  );

  if (sentTo) {
    return (
      <AuthCard title={t("auth.forgot.sentTitle")} footer={back}>
        <div className="flex flex-col gap-4">
          <MailCheck className="h-6 w-6 text-accent" strokeWidth={1.5} aria-hidden />
          <p role="status" className="text-sm leading-relaxed text-muted">
            {t("auth.forgot.sentBody", { email: sentTo })}
          </p>
        </div>
      </AuthCard>
    );
  }

  const err = form.errorKey("email") ? t(form.errorKey("email")!) : undefined;
  return (
    <AuthCard title={t("auth.forgot.title")} subtitle={t("auth.forgot.body")} footer={back}>
      <form ref={form.formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <Field id="email" label={t("auth.email")} error={err}>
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
            invalid={!!err}
            aria-describedby={describedBy("email", err)}
            className="rtl:text-right"
          />
        </Field>
        {formError && (
          <p role="alert" className="text-sm text-danger">
            {t(formError)}
          </p>
        )}
        <Button type="submit" size="lg" fullWidth disabled={submitting} aria-busy={submitting}>
          {submitting ? t("auth.forgot.submitting") : t("auth.forgot.submit")}
        </Button>
      </form>
    </AuthCard>
  );
}
