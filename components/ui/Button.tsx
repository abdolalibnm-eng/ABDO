import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "link";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const base =
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-sm text-xs font-medium uppercase tracking-label transition duration-200 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 motion-reduce:active:scale-100";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-fg text-bg hover:bg-accent",
  secondary: "border border-line-strong bg-transparent text-fg hover:border-fg",
  ghost: "bg-transparent text-fg hover:bg-elevated",
  danger: "border border-danger bg-transparent text-danger hover:bg-danger hover:text-fg",
  link: "h-auto px-0 normal-case tracking-normal text-sm text-muted underline-offset-4 hover:text-fg hover:underline active:scale-100",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-4",
  md: "h-11 px-6",
  lg: "h-14 px-8 text-[0.8125rem]",
  icon: "h-11 w-11 p-0",
};

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) {
  return cn(base, variants[variant], variant === "link" ? "" : sizes[size], className);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", fullWidth, className, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={buttonClasses(variant, size, cn(fullWidth && "w-full", className))}
      {...props}
    />
  );
});
