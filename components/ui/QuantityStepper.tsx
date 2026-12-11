"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface QuantityStepperProps {
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
  decreaseLabel: string;
  increaseLabel: string;
  label: string;
  size?: "sm" | "md";
  disabled?: boolean;
}

export function QuantityStepper({
  value,
  min = 1,
  max,
  onChange,
  decreaseLabel,
  increaseLabel,
  label,
  size = "md",
  disabled,
}: QuantityStepperProps) {
  const h = size === "sm" ? "h-9 w-9" : "h-12 w-12";
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("inline-flex items-center rounded-sm border border-line-strong", disabled && "opacity-40")}
    >
      <button
        type="button"
        className={cn(h, "flex items-center justify-center text-fg transition-colors hover:bg-elevated disabled:text-muted/40 disabled:hover:bg-transparent")}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={disabled || value <= min}
        aria-label={decreaseLabel}
      >
        <Minus className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
      </button>
      <output aria-live="polite" className={cn("min-w-8 text-center text-sm tabular-nums", size === "sm" && "min-w-6 text-xs")}>
        {value}
      </output>
      <button
        type="button"
        className={cn(h, "flex items-center justify-center text-fg transition-colors hover:bg-elevated disabled:text-muted/40 disabled:hover:bg-transparent")}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        aria-label={increaseLabel}
      >
        <Plus className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
      </button>
    </div>
  );
}
