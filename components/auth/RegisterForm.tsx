"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { MailCheck } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Field, describedBy } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useZodForm } from "@/lib/hooks/useZodForm";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { safeNext, signUp } from "@/lib/services/auth";
import { useAuthStore } from "@/lib/store/authStore";
import { registerSchema, type RegisterField } from "@/lib/utils/validation";
import { AuthCard, AuthDivider } from "./AuthCard";
import { GoogleButton } from "./GoogleButton";
import { PasswordStrength } from "./PasswordStrength";

export function RegisterForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const user = useAuthStore((s) => s.user);
  const form = useZodForm(registerSchema, { fullName: "", phone: "", email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<TranslationKey | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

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
    const result = await signUp({ ...data, next });
    setSubmitting(false);
    if (!result.ok) return setFormError(result.error);
    if (result.data.needsVerification) setSentTo(data.email);
  };

  if (sentTo) {
    return (
      <AuthCard title={t("auth.register.checkEmailTitle")}>
        <div className="flex flex-col gap-6">
          <MailCheck className="h-6 w-6 text-accent" strokeWidth={1.5} aria-hidden />
          <p role="status" className="text-sm leading-relaxed text-muted">
            {t("auth.register.checkEmailBody", { email: sentTo })}
          </p>
          <Link href="/shop" className={buttonClasses("secondary", "md", "w-full")}>
            {t("common.continueShopping")}
          </Link>
        </div>
      </AuthCard>
    );
  }

  const err = (f: RegisterField) => (form.errorKey(f) ? t(form.errorKey(f)!) : undefined);
  const loginHref = `/login${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <AuthCard
      title={t("auth.register.title")}
      subtitle={t("auth.register.subtitle")}
      footer={
        <div className="flex flex-col gap-2">
          <p>
            {t("auth.register.haveAccount")}{" "}
            <Link href={loginHref} className="link-underline text-fg">
              {t("auth.register.login")}
            </Link>
          </p>
          <p className="text-xs">{t("auth.register.noLoginNeeded")}</p>
        </div>
      }
    >
      <div className="flex flex-col gap-6">
        <GoogleButton next={next} />
        <AuthDivider label={t("auth.or")} />
        <form ref={form.formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
          <Field id="fullName" label={t("auth.register.fullName")} error={err("fullName")}>
            <Input
              id="fullName"
              name="fullName"
              autoComplete="name"
              placeholder={t("checkout.fullNamePlaceholder")}
              value={form.values.fullName}
              onChange={(e) => form.setField("fullName", e.target.value)}
              onBlur={() => form.onBlur("fullName")}
              invalid={!!err("fullName")}
              aria-describedby={describedBy("fullName", err("fullName"))}
            />
          </Field>
          <Field id="phone" label={t("auth.register.phone")} error={err("phone")} hint={t("checkout.phoneHint")}>
            <Input
              id="phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              dir="ltr"
              placeholder={t("checkout.phonePlaceholder")}
              value={form.values.phone}
              onChange={(e) => form.setField("phone", e.target.value)}
              onBlur={() => form.onBlur("phone")}
              invalid={!!err("phone")}
              aria-describedby={describedBy("phone", err("phone"), t("checkout.phoneHint"))}
              className="rtl:text-right"
            />
          </Field>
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
          <Field id="password" label={t("auth.password")} error={err("password")} hint={t("auth.register.passwordHint")}>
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
          {formError && (
            <p role="alert" className="text-sm text-danger">
              {t(formError)}
            </p>
          )}
          <Button type="submit" size="lg" fullWidth disabled={submitting} aria-busy={submitting}>
            {submitting ? t("auth.register.submitting") : t("auth.register.submit")}
          </Button>
        </form>
      </div>
    </AuthCard>
  );
}
