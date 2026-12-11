"use client";

import { forwardRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Input, type InputProps } from "./Input";

interface PasswordInputProps extends Omit<InputProps, "type"> {
  showLabel: string;
  hideLabel: string;
}

/** Password field with a show/hide toggle (44px touch target). */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput(
  { showLabel, hideLabel, className, ...props },
  ref,
) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input
        ref={ref}
        type={visible ? "text" : "password"}
        dir="ltr"
        spellCheck={false}
        autoCapitalize="none"
        className={cn("pe-12 rtl:text-right", className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? hideLabel : showLabel}
        aria-pressed={visible}
        className="absolute inset-y-0 end-0 flex w-12 items-center justify-center text-muted transition-colors duration-150 hover:text-fg"
      >
        <Icon className="h-4 w-4" strokeWidth={1.5} aria-hidden />
      </button>
    </div>
  );
});
