import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

interface FieldProps {
  id: string;
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  optionalLabel?: string;
  className?: string;
  children: ReactNode;
}

/** Label + control + hint/error wiring. Controls should set aria-describedby={describedBy(id, ...)} */
export function Field({ id, label, error, hint, optionalLabel, className, children }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className="flex items-baseline justify-between text-2xs uppercase tracking-label text-muted">
        <span>{label}</span>
        {optionalLabel && <span className="normal-case tracking-normal">{optionalLabel}</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function describedBy(id: string, error?: string, hint?: ReactNode): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}
