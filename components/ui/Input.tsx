import { forwardRef, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export const controlClasses = (invalid?: boolean) =>
  cn(
    "w-full rounded-sm border bg-surface px-4 text-sm text-fg placeholder:text-muted/70 transition-colors duration-200 ease-out hover:border-line-strong focus:border-accent focus:outline-none focus-visible:outline-none",
    invalid ? "border-danger hover:border-danger focus:border-danger" : "border-line",
  );

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { invalid, className, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(controlClasses(invalid), "h-12", className)}
      {...props}
    />
  );
});

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { invalid, className, rows = 3, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={invalid || undefined}
      className={cn(controlClasses(invalid), "resize-y py-3 leading-relaxed", className)}
      {...props}
    />
  );
});
