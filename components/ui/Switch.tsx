"use client";

import { cn } from "@/lib/utils/cn";

interface SwitchProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  hint?: string;
}

export function Switch({ id, checked, onChange, label, hint }: SwitchProps) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <div className="flex flex-col">
        <label htmlFor={id} className="cursor-pointer text-sm text-fg">
          {label}
        </label>
        {hint && <span className="text-xs text-muted">{hint}</span>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-sm border transition-colors duration-200 ease-out",
          checked ? "border-fg bg-fg" : "border-line-strong bg-surface",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "absolute top-0.5 h-[1.125rem] w-[1.125rem] rounded-sm transition-all duration-200 ease-out",
            checked ? "bg-bg ltr:left-[1.375rem] rtl:right-[1.375rem]" : "bg-muted ltr:left-0.5 rtl:right-0.5",
          )}
        />
      </button>
    </div>
  );
}
