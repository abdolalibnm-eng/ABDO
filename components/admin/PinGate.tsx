"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Lock } from "lucide-react";
import { Wordmark } from "@/components/layout/Wordmark";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useAdminStore } from "@/lib/store/adminStore";
import { useHydrated } from "@/lib/store/hydrationStore";

/*
 * Client-side PIN gate. NOT real security (see lib/store/adminStore.ts):
 * replace with Supabase Auth + Row Level Security before going public.
 */
export function PinGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const hydrated = useHydrated();
  const sessionExpiresAt = useAdminStore((s) => s.sessionExpiresAt);
  const lockedUntil = useAdminStore((s) => s.lockedUntil);
  const unlock = useAdminStore((s) => s.unlock);
  const logout = useAdminStore((s) => s.logout);
  const [now, setNow] = useState(() => Date.now());
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [expiredNotice, setExpiredNotice] = useState(false);
  const [checking, setChecking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  // Tick every second while locked, every 30s otherwise, to expire sessions.
  const locked = lockedUntil !== null && lockedUntil > now;
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), locked ? 1000 : 30000);
    return () => window.clearInterval(interval);
  }, [locked]);

  const valid = sessionExpiresAt !== null && sessionExpiresAt > now;

  useEffect(() => {
    if (hydrated && sessionExpiresAt !== null && sessionExpiresAt <= now) {
      logout();
      setExpiredNotice(true);
    }
  }, [hydrated, sessionExpiresAt, now, logout]);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center" aria-busy="true">
        <Skeleton className="h-64 w-80" />
      </div>
    );
  }

  if (valid) return <>{children}</>;

  const secondsLeft = locked && lockedUntil ? Math.ceil((lockedUntil - now) / 1000) : 0;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (locked || checking || !pin) return;
    setChecking(true);
    const result = await unlock(pin);
    setChecking(false);
    setPin("");
    setNow(Date.now());
    if (result.ok) {
      setError(null);
      setExpiredNotice(false);
      return;
    }
    if (result.reason === "wrong") setError(t("admin.pinWrong", { count: result.attemptsLeft }));
    else setError(null);
    inputRef.current?.focus();
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="mb-12 flex justify-center">
          <Wordmark />
        </div>
        <form onSubmit={onSubmit} className="flex flex-col gap-6 border border-line bg-surface p-8" noValidate>
          <div className="flex flex-col gap-2">
            <Lock className="mb-2 h-5 w-5 text-accent" strokeWidth={1.5} aria-hidden />
            <h1 className="text-xs uppercase tracking-label text-fg">{t("admin.pinTitle")}</h1>
            <p className="text-sm text-muted">{expiredNotice ? t("admin.sessionExpired") : t("admin.pinPrompt")}</p>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor={id} className="text-2xs uppercase tracking-label text-muted">
              {t("admin.pinLabel")}
            </label>
            <Input
              ref={inputRef}
              id={id}
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              autoFocus
              maxLength={12}
              value={pin}
              disabled={locked}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              invalid={!!error || locked}
              aria-describedby={`${id}-status`}
              className="text-center text-lg tracking-[0.5em]"
              dir="ltr"
            />
            <p id={`${id}-status`} role="alert" className="min-h-4 text-xs text-danger">
              {locked ? t("admin.pinLocked", { seconds: secondsLeft }) : error}
            </p>
          </div>
          <Button type="submit" fullWidth disabled={locked || checking || pin.length === 0}>
            {t("admin.pinSubmit")}
          </Button>
        </form>
        <p className="mt-6 text-center text-xs leading-relaxed text-muted">{t("admin.pinNotice")}</p>
      </div>
    </div>
  );
}
