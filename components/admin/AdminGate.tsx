"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Lock, ShieldX } from "lucide-react";
import { Wordmark } from "@/components/layout/Wordmark";
import { Button } from "@/components/ui/Button";
import { Field, describedBy } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Skeleton } from "@/components/ui/Skeleton";
import { useZodForm } from "@/lib/hooks/useZodForm";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { signIn, signOut } from "@/lib/services/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { selectIsAdmin, useAuthStore } from "@/lib/store/authStore";
import { useCustomerStore } from "@/lib/store/customerStore";
import { useDiscountStore } from "@/lib/store/discountStore";
import { useOrderStore } from "@/lib/store/orderStore";
import { loginSchema } from "@/lib/utils/validation";

/**
 * Admin access = a Supabase Auth session whose profile has role "admin".
 * This gate only shapes the UI: every admin read and write is enforced by
 * Row Level Security and the admin RPCs in supabase/schema.sql.
 */
export function AdminGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const status = useAuthStore((s) => s.status);
  const profileStatus = useAuthStore((s) => s.profileStatus);
  const isAdmin = useAuthStore(selectIsAdmin);

  useEffect(() => {
    if (!isAdmin) return;
    void useOrderStore.getState().load();
    void useDiscountStore.getState().load();
    void useCustomerStore.getState().load();
  }, [isAdmin]);

  if (!isSupabaseConfigured) {
    return (
      <GateFrame>
        <p role="alert" className="text-sm text-danger">
          {t("admin.login.notConfigured")}
        </p>
      </GateFrame>
    );
  }

  if (status === "loading" || (status === "signedIn" && profileStatus !== "ready")) {
    return (
      <div className="flex min-h-screen items-center justify-center" aria-busy="true">
        <Skeleton className="h-64 w-80" />
      </div>
    );
  }

  if (status === "guest") return <AdminLogin />;

  if (!isAdmin) {
    return (
      <GateFrame>
        <div className="flex flex-col gap-4">
          <ShieldX className="h-5 w-5 text-danger" strokeWidth={1.5} aria-hidden />
          <h1 className="text-xs uppercase tracking-label text-fg">{t("admin.login.title")}</h1>
          <p role="alert" className="text-sm text-muted">
            {t("admin.login.notAdmin")}
          </p>
          <Button variant="secondary" fullWidth onClick={() => void signOut()}>
            {t("admin.login.switchAccount")}
          </Button>
        </div>
      </GateFrame>
    );
  }

  return <>{children}</>;
}

function GateFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="mb-12 flex justify-center">
          <Wordmark />
        </div>
        <div className="border border-line bg-surface p-8">{children}</div>
      </div>
    </div>
  );
}

function AdminLogin() {
  const { t } = useTranslation();
  const form = useZodForm(loginSchema, { email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<TranslationKey | null>(null);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setFormError(null);
    const data = form.validate();
    if (!data) return;
    setBusy(true);
    const result = await signIn(data.email, data.password);
    setBusy(false);
    if (!result.ok) setFormError(result.error);
  };

  const err = (f: "email" | "password") => (form.errorKey(f) ? t(form.errorKey(f)!) : undefined);

  return (
    <GateFrame>
      <form ref={form.formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Lock className="mb-2 h-5 w-5 text-accent" strokeWidth={1.5} aria-hidden />
          <h1 className="text-xs uppercase tracking-label text-fg">{t("admin.login.title")}</h1>
          <p className="text-sm text-muted">{t("admin.login.body")}</p>
        </div>
        <Field id="admin-email" label={t("auth.email")} error={err("email")}>
          <Input
            id="admin-email"
            name="email"
            type="email"
            autoComplete="username"
            dir="ltr"
            autoFocus
            value={form.values.email}
            onChange={(e) => form.setField("email", e.target.value)}
            onBlur={() => form.onBlur("email")}
            invalid={!!err("email")}
            aria-describedby={describedBy("admin-email", err("email"))}
            className="rtl:text-right"
          />
        </Field>
        <Field id="admin-password" label={t("auth.password")} error={err("password")}>
          <PasswordInput
            id="admin-password"
            name="password"
            autoComplete="current-password"
            showLabel={t("auth.showPassword")}
            hideLabel={t("auth.hidePassword")}
            value={form.values.password}
            onChange={(e) => form.setField("password", e.target.value)}
            onBlur={() => form.onBlur("password")}
            invalid={!!err("password")}
            aria-describedby={describedBy("admin-password", err("password"))}
          />
        </Field>
        {formError && (
          <p role="alert" className="text-sm text-danger">
            {t(formError)}
          </p>
        )}
        <Button type="submit" fullWidth disabled={busy} aria-busy={busy}>
          {busy ? t("auth.login.submitting") : t("auth.login.submit")}
        </Button>
      </form>
    </GateFrame>
  );
}
