"use client";

import { useId, useState, type FormEvent } from "react";
import { Check, Tag, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useCartStore } from "@/lib/store/cartStore";
import { useDiscountStore } from "@/lib/store/discountStore";
import { evaluateDiscount, normalizeCode, type DiscountEvaluation } from "@/lib/utils/discount";
import { formatPrice } from "@/lib/utils/format";

interface DiscountCodeInputProps {
  subtotal: number;
  evaluation: DiscountEvaluation | null;
}

export function DiscountCodeInput({ subtotal, evaluation }: DiscountCodeInputProps) {
  const { t, locale } = useTranslation();
  const id = useId();
  const applied = useCartStore((s) => s.discountCode);
  const apply = useCartStore((s) => s.applyDiscountCode);
  const removeCode = useCartStore((s) => s.removeDiscountCode);
  const lookup = useDiscountStore((s) => s.lookup);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const reasonMessage = (result: Extract<DiscountEvaluation, { ok: false }>) => {
    if (result.reason === "inactive") return t("cart.codeInactive");
    if (result.reason === "minOrder" && result.minOrder) {
      return t("cart.codeMinOrder", {
        amount: formatPrice(result.minOrder - subtotal, locale),
        min: formatPrice(result.minOrder, locale),
      });
    }
    return t("cart.codeNotFound");
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (checking) return;
    const code = normalizeCode(value);
    if (!code) {
      setError(t("cart.codeEmpty"));
      return;
    }
    setChecking(true);
    let found;
    try {
      found = await lookup(code, true);
    } catch {
      setChecking(false);
      setError(t("auth.errors.network"));
      return;
    }
    setChecking(false);
    const result = evaluateDiscount(found, subtotal);
    // minOrder failures are still saved so the code activates once the cart grows.
    if (!result.ok && result.reason !== "minOrder") {
      setError(reasonMessage(result));
      return;
    }
    apply(code);
    setValue("");
    setError(null);
  };

  if (applied) {
    const ok = evaluation?.ok;
    return (
      <div className="flex flex-col gap-2">
        <div className="flex min-h-11 items-center justify-between gap-3 border border-line px-3">
          <span className="flex items-center gap-2 text-xs uppercase tracking-label text-fg">
            <Tag className="h-3.5 w-3.5 text-muted" strokeWidth={1.5} aria-hidden />
            {applied}
          </span>
          <button
            type="button"
            onClick={removeCode}
            aria-label={t("cart.removeCode", { code: applied })}
            className="flex h-9 w-9 items-center justify-center text-muted hover:text-fg"
          >
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          </button>
        </div>
        <p role="status" className={ok ? "flex items-center gap-1.5 text-xs text-accent" : "text-xs text-danger"}>
          {ok && <Check className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />}
          {ok ? t("cart.codeApplied", { code: applied }) : evaluation && !evaluation.ok ? reasonMessage(evaluation) : null}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} noValidate className="flex flex-col gap-2">
      <label htmlFor={id} className="text-2xs uppercase tracking-label text-muted">
        {t("cart.discountCode")}
      </label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          placeholder={t("cart.discountPlaceholder")}
          autoCapitalize="characters"
          autoComplete="off"
          invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className="h-11 uppercase placeholder:normal-case"
        />
        <Button type="submit" variant="secondary" className="shrink-0" disabled={checking} aria-busy={checking}>
          {t("cart.apply")}
        </Button>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
