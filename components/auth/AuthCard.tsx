import type { ReactNode } from "react";

/** Centered, minimal frame shared by every auth screen. */
export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[80vh] w-full max-w-md flex-col justify-center px-6 pb-24 pt-[calc(theme(spacing.header)+3rem)]">
      <div className="mb-8 flex flex-col gap-3">
        <h1 className="text-3xl font-semibold uppercase tracking-tight text-fg sm:text-4xl">{title}</h1>
        {subtitle && <p className="text-sm leading-relaxed text-muted">{subtitle}</p>}
      </div>
      {children}
      {footer && <div className="mt-8 border-t border-line pt-6 text-sm text-muted">{footer}</div>}
    </div>
  );
}

export function AuthDivider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-4 text-2xs uppercase tracking-label text-muted" role="separator">
      <span className="h-px flex-1 bg-line" />
      {label}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
