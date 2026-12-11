"use client";

import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { useToastStore, type Toast } from "@/lib/store/toastStore";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { cn } from "@/lib/utils/cn";

function ToastItem({ toast, onDismiss, dismissLabel }: { toast: Toast; onDismiss: () => void; dismissLabel: string }) {
  const Icon = toast.variant === "error" ? AlertCircle : CheckCircle2;
  return (
    <div
      role={toast.variant === "error" ? "alert" : "status"}
      className="pointer-events-auto flex w-full animate-slide-up items-center gap-3 border border-line-strong bg-elevated py-3 ps-4 pe-2 text-sm text-fg sm:w-96"
    >
      <Icon
        className={cn("h-4 w-4 shrink-0", toast.variant === "error" ? "text-danger" : "text-accent")}
        strokeWidth={1.5}
        aria-hidden
      />
      <p className="flex-1 leading-snug">{toast.message}</p>
      {toast.action && (
        <button
          type="button"
          onClick={() => {
            toast.action?.onClick();
            onDismiss();
          }}
          className="h-9 shrink-0 px-2 text-2xs uppercase tracking-label text-fg underline-offset-4 hover:underline"
        >
          {toast.action.label}
        </button>
      )}
      <button
        type="button"
        onClick={onDismiss}
        aria-label={dismissLabel}
        className="flex h-9 w-9 shrink-0 items-center justify-center text-muted hover:text-fg"
      >
        <X className="h-4 w-4" strokeWidth={1.5} aria-hidden />
      </button>
    </div>
  );
}

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);
  const { t } = useTranslation();

  return (
    <section
      aria-label={t("toast.notifications")}
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 top-20 z-[70] flex flex-col items-center gap-2 sm:inset-x-auto sm:end-6 sm:items-end"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={() => dismiss(toast.id)} dismissLabel={t("toast.dismiss")} />
      ))}
    </section>
  );
}
