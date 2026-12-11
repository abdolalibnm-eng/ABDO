"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, describedBy } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { useZodForm } from "@/lib/hooks/useZodForm";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { repositories } from "@/lib/repositories";
import { updateEmail } from "@/lib/services/auth";
import { useAuthStore } from "@/lib/store/authStore";
import { toast } from "@/lib/store/toastStore";
import { formatPhone } from "@/lib/utils/format";
import { normalizeMoroccanPhone } from "@/lib/utils/phone";
import { profileSchema, type ProfileField } from "@/lib/utils/validation";
import { buttonClasses } from "@/components/ui/Button";

export function ProfileTab() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const setProfile = useAuthStore((s) => s.setProfile);
  const initial = {
    fullName: profile?.fullName ?? "",
    phone: profile?.phone ? formatPhone(profile.phone) : "",
    email: user?.email ?? "",
  };
  const form = useZodForm(profileSchema, initial);
  const [busy, setBusy] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  // Profile arrives after the first render on a fresh load.
  const { setValues } = form;
  useEffect(() => {
    setValues({
      fullName: profile?.fullName ?? "",
      phone: profile?.phone ? formatPhone(profile.phone) : "",
      email: user?.email ?? "",
    });
  }, [profile, user?.email, setValues]);

  if (!user) return null;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const data = form.validate();
    if (!data) return;
    setBusy(true);
    try {
      const updated = await repositories.customers.updateProfile(user.id, {
        fullName: data.fullName.trim(),
        phone: data.phone ? normalizeMoroccanPhone(data.phone) : "",
      });
      setProfile(updated);
      const newEmail = data.email.trim().toLowerCase();
      if (newEmail !== user.email.toLowerCase()) {
        const result = await updateEmail(newEmail);
        if (!result.ok) {
          toast(t(result.error), { variant: "error" });
          return;
        }
        setPendingEmail(newEmail);
      }
      toast(t("account.profile.saved"), { variant: "success" });
    } catch {
      toast(t("auth.errors.generic"), { variant: "error" });
    } finally {
      setBusy(false);
    }
  };

  const err = (f: ProfileField) => (form.errorKey(f) ? t(form.errorKey(f)!) : undefined);

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_18rem]">
      <form ref={form.formRef} onSubmit={onSubmit} noValidate className="flex max-w-xl flex-col gap-6">
        <Field id="fullName" label={t("account.profile.fullName")} error={err("fullName")}>
          <Input
            id="fullName"
            name="fullName"
            autoComplete="name"
            value={form.values.fullName}
            onChange={(e) => form.setField("fullName", e.target.value)}
            onBlur={() => form.onBlur("fullName")}
            invalid={!!err("fullName")}
            aria-describedby={describedBy("fullName", err("fullName"))}
          />
        </Field>
        <Field id="phone" label={t("account.profile.phone")} error={err("phone")} hint={t("checkout.phoneHint")}>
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
        <Field id="email" label={t("account.profile.email")} error={err("email")} hint={t("account.profile.emailHint")}>
          <Input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            dir="ltr"
            value={form.values.email}
            onChange={(e) => form.setField("email", e.target.value)}
            onBlur={() => form.onBlur("email")}
            invalid={!!err("email")}
            aria-describedby={describedBy("email", err("email"), t("account.profile.emailHint"))}
            className="rtl:text-right"
          />
        </Field>
        {pendingEmail && (
          <p role="status" className="border border-line p-4 text-sm text-muted">
            {t("account.profile.emailPending", { email: pendingEmail })}
          </p>
        )}
        <Button type="submit" className="self-start" disabled={busy} aria-busy={busy}>
          {busy ? t("account.profile.saving") : t("account.profile.save")}
        </Button>
      </form>

      <aside className="flex flex-col gap-4 border-t border-line pt-8 lg:border-s lg:border-t-0 lg:ps-8 lg:pt-0">
        <h2 className="text-2xs uppercase tracking-label text-muted">{t("account.profile.password")}</h2>
        <Link href="/auth/reset-password" className={buttonClasses("secondary", "md", "self-start")}>
          {t("account.profile.changePassword")}
        </Link>
      </aside>
    </div>
  );
}
