import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export type BadgeVariant = "default" | "solid" | "outline" | "muted" | "danger";

const variants: Record<BadgeVariant, string> = {
  default: "bg-elevated text-fg",
  solid: "bg-fg text-bg",
  outline: "border border-line-strong text-fg",
  muted: "border border-line text-muted",
  danger: "bg-danger text-fg",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ variant = "default", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center whitespace-nowrap rounded-sm px-2 text-2xs font-medium uppercase tracking-label",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
