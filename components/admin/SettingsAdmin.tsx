"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { KeyRound, Megaphone, MessageCircle, Truck } from "lucide-react";
import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { Button } from "@/components/ui/Button";
import { Field, describedBy } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Skeleton } from "@/components/ui/Skeleton";
import { useZodForm } from "@/lib/hooks/useZodForm";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { RepositoryError } from "@/lib/repositories";
import { changePassword } from "@/lib/services/auth";
import { useStoreSettingsStore } from "@/lib/store/storeSettingsStore";
import { toast } from "@/lib/store/toastStore";
import { formatPrice } from "@/lib/utils/format";
import {
  changePasswordSchema,
  storeSettingsSchema,
  type ChangePasswordField,
  type StoreSettingsField,
} from "@/lib/utils/validation";
import type { StoreSettings } from "@/types";
import { AdminPageHeader } from "./AdminPageHeader";

function Card({ icon: Icon, title, hint, children }: { icon: typeof Truck; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5 border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2 text-2xs uppercase tracking-label text-fg">
          <Icon className="h-4 w-4 text-muted" strokeWidth={1.5} aria-hidden />
          {title}
        </h2>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

const toForm = (s: StoreSettings) => ({
  whatsappNumber: s.whatsappNumber,
  announcementEn: s.announcement.en,
  announcementAr: s.announcement.ar,
  deliveryFee: String(s.deliveryFee),
  freeDeliveryThreshold: s.freeDeliveryThreshold === null ? "" : String(s.freeDeliveryThreshold),
});

export function SettingsAdmin() {
  const { t } = useTranslation();
  const status = useStoreSettingsStore((s) => s.status);
  const settings = useStoreSettingsStore((s) => s.settings);

  return (
    <>
      <AdminPageHeader title={t("admin.settingsPage.title")} meta={t("admin.settingsPage.subtitle")} />
      {status !== "ready" ? (
        <div className="flex flex-col gap-4" aria-busy="true">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : (
        // Keyed on the saved row so a change from another tab (Realtime) resets the form.
        <StoreSettingsForm key={settings.catalogVersion + JSON.stringify(toForm(settings))} settings={settings} />
      )}
      <PasswordForm />
    </>
  );
}

function StoreSettingsForm({ settings }: { settings: StoreSettings }) {
  const { t, locale } = useTranslation();
  const save = useStoreSettingsStore((s) => s.save);
  const form = useZodForm(storeSettingsSchema, toForm(settings));
  const [saving, setSaving] = useState(false);
  const v = form.values;

  const err = (f: StoreSettingsField) => (form.errorKey(f) ? t(form.errorKey(f)!) : undefined);
  const input = (f: StoreSettingsField) => ({
    id: `st-${f}`,
    name: f,
    value: v[f],
    onChange: (e: { target: { value: string } }) => form.setField(f, e.target.value),
    onBlur: () => form.onBlur(f),
    invalid: !!err(f),
    "aria-describedby": describedBy(`st-${f}`, err(f), "hint"),
  });

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const data = form.validate();
    if (!data || saving) return;
    setSaving(true);
    try {
      await save({
        whatsappNumber: data.whatsappNumber,
        announcement: { en: data.announcementEn, ar: data.announcementAr },
        deliveryFee: data.deliveryFee,
        freeDeliveryThreshold: data.freeDeliveryThreshold,
      });
      toast(t("admin.settingsPage.saved"), { variant: "success" });
    } catch (error) {
      toast(
        error instanceof RepositoryError && error.code === "forbidden" ? t("admin.saveFailedForbidden") : t("admin.settingsPage.saveFailed"),
        { variant: "error" },
      );
    } finally {
      setSaving(false);
    }
  };

  const fee = Number(v.deliveryFee);
  const threshold = Number(v.freeDeliveryThreshold);
  const deliverySummary =
    !Number.isFinite(fee) || v.deliveryFee.trim() === ""
      ? ""
      : fee === 0
        ? t("admin.settingsPage.deliveryAlwaysFree")
        : v.freeDeliveryThreshold.trim() !== "" && threshold > 0
          ? t("admin.settingsPage.deliverySummaryThreshold", {
              fee: formatPrice(fee, locale),
              threshold: formatPrice(threshold, locale),
            })
          : t("admin.settingsPage.deliverySummary", { fee: formatPrice(fee, locale) });

  return (
    <form ref={form.formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <Card icon={MessageCircle} title={t("admin.settingsPage.whatsappTitle")} hint={t("admin.settingsPage.whatsappHint")}>
        <Field id="st-whatsappNumber" label={t("admin.settingsPage.whatsapp")} error={err("whatsappNumber")} hint={t("admin.settingsPage.whatsappFormat")}>
          <Input {...input("whatsappNumber")} type="tel" inputMode="tel" dir="ltr" autoComplete="off" className="max-w-sm rtl:text-right" />
        </Field>
      </Card>

      <Card icon={Megaphone} title={t("admin.settingsPage.announcementTitle")} hint={t("admin.settingsPage.announcementHint")}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="st-announcementEn" label={t("admin.settingsPage.announcementEn")} error={err("announcementEn")}>
            <Input {...input("announcementEn")} dir="ltr" lang="en" maxLength={160} />
          </Field>
          <Field id="st-announcementAr" label={t("admin.settingsPage.announcementAr")} error={err("announcementAr")}>
            <Input {...input("announcementAr")} dir="rtl" lang="ar" maxLength={160} />
          </Field>
        </div>
        {(v.announcementEn.trim() || v.announcementAr.trim()) && (
          <div className="flex flex-col gap-2">
            <p className="text-2xs uppercase tracking-label text-muted">{t("admin.settingsPage.preview")}</p>
            {(["en", "ar"] as const).map((lang) =>
              (lang === "en" ? v.announcementEn : v.announcementAr).trim() ? (
                <div key={lang} dir={lang === "ar" ? "rtl" : "ltr"} className="flex h-8 items-center justify-center bg-fg px-4 text-bg">
                  <span className="truncate text-2xs uppercase tracking-label">
                    {lang === "en" ? v.announcementEn : v.announcementAr}
                  </span>
                </div>
              ) : null,
            )}
          </div>
        )}
      </Card>

      <Card icon={Truck} title={t("admin.settingsPage.deliveryTitle")} hint={t("admin.settingsPage.deliveryHint")}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="st-deliveryFee" label={t("admin.settingsPage.deliveryFee")} error={err("deliveryFee")} hint={t("admin.settingsPage.deliveryFeeHint")}>
            <Input {...input("deliveryFee")} type="number" inputMode="numeric" min={0} step={1} />
          </Field>
          <Field
            id="st-freeDeliveryThreshold"
            label={t("admin.settingsPage.freeThreshold")}
            error={err("freeDeliveryThreshold")}
            hint={t("admin.settingsPage.freeThresholdHint")}
          >
            <Input {...input("freeDeliveryThreshold")} type="number" inputMode="numeric" min={1} step={1} />
          </Field>
        </div>
        {deliverySummary && <p className="text-sm text-fg">{deliverySummary}</p>}
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving} aria-busy={saving}>
          {saving ? t("admin.settingsPage.saving") : t("admin.settingsPage.save")}
        </Button>
      </div>
    </form>
  );
}

function PasswordForm() {
  const { t } = useTranslation();
  const form = useZodForm(changePasswordSchema, { current: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<TranslationKey | null>(null);

  const err = (f: ChangePasswordField) => (form.errorKey(f) ? t(form.errorKey(f)!) : undefined);
  const field = (f: ChangePasswordField, label: string, autoComplete: string, hint?: string, extra?: ReactNode) => (
    <Field id={`pw-${f}`} label={label} error={err(f)} hint={hint}>
      <PasswordInput
        id={`pw-${f}`}
        name={f}
        autoComplete={autoComplete}
        showLabel={t("auth.showPassword")}
        hideLabel={t("auth.hidePassword")}
        value={form.values[f]}
        onChange={(e) => {
          form.setField(f, e.target.value);
          if (f === "current") setFormError(null);
        }}
        onBlur={() => form.onBlur(f)}
        invalid={!!err(f)}
        aria-describedby={describedBy(`pw-${f}`, err(f), hint ? "hint" : undefined)}
      />
      {extra}
    </Field>
  );

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const data = form.validate();
    if (!data || busy) return;
    setBusy(true);
    const result = await changePassword(data.current, data.password);
    setBusy(false);
    if (!result.ok) {
      setFormError(result.error);
      toast(t(result.error), { variant: "error" });
      return;
    }
    form.setValues({ current: "", password: "", confirm: "" });
    toast(t("admin.settingsPage.passwordChanged"), { variant: "success" });
  };

  return (
    <form ref={form.formRef} onSubmit={onSubmit} noValidate>
      <Card icon={KeyRound} title={t("admin.settingsPage.passwordTitle")} hint={t("admin.settingsPage.passwordHint")}>
        <div className="grid gap-5 sm:grid-cols-3">
          {field("current", t("admin.settingsPage.currentPassword"), "current-password")}
          {field(
            "password",
            t("admin.settingsPage.newPassword"),
            "new-password",
            t("auth.register.passwordHint"),
            <PasswordStrength password={form.values.password} />,
          )}
          {field("confirm", t("auth.reset.confirm"), "new-password")}
        </div>
        {formError && (
          <p role="alert" className="text-sm text-danger">
            {t(formError)}
          </p>
        )}
        <div className="flex justify-end">
          <Button type="submit" variant="secondary" disabled={busy} aria-busy={busy}>
            {t("admin.settingsPage.changePassword")}
          </Button>
        </div>
      </Card>
    </form>
  );
}
