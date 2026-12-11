"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { AlertTriangle, Banknote, Lock, ShoppingBag } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, describedBy } from "@/components/ui/Field";
import { Input, Textarea } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Skeleton, SkeletonText } from "@/components/ui/Skeleton";
import { MOROCCAN_CITIES, OTHER_CITY } from "@/data/cities";
import { useCart } from "@/lib/hooks/useCart";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { placeOrder } from "@/lib/services/checkout";
import { useCartStore } from "@/lib/store/cartStore";
import { useHydrated } from "@/lib/store/hydrationStore";
import { useOrderStore } from "@/lib/store/orderStore";
import { useProductStore } from "@/lib/store/productStore";
import { useDiscountStore } from "@/lib/store/discountStore";
import {
  checkoutSchema,
  toFieldErrors,
  type CheckoutField,
  type CheckoutFormValues,
  type FieldErrors,
} from "@/lib/utils/validation";
import type { StockIssue } from "@/types";
import { OrderSummary } from "./OrderSummary";

const EMPTY: Required<CheckoutFormValues> = {
  fullName: "",
  phone: "",
  city: "",
  otherCity: "",
  address: "",
  notes: "",
};

export function CheckoutView() {
  const { t, l, locale } = useTranslation();
  const router = useRouter();
  const hydrated = useHydrated();
  const productsReady = useProductStore((s) => s.status === "ready");
  const summary = useCart();
  const cartItems = useCartStore((s) => s.items);
  const discountCode = useCartStore((s) => s.discountCode);
  const replaceItems = useCartStore((s) => s.replaceItems);
  const clearCart = useCartStore((s) => s.clear);

  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<CheckoutField>>({});
  const [touched, setTouched] = useState<Partial<Record<CheckoutField, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [stockMessages, setStockMessages] = useState<string[]>([]);
  const formRef = useRef<HTMLFormElement>(null);

  const validateField = (field: CheckoutField, next = values) => {
    const result = checkoutSchema.safeParse(next);
    const fieldErrors = result.success ? {} : toFieldErrors<CheckoutField>(result.error);
    setErrors((prev) => ({ ...prev, [field]: fieldErrors[field] }));
  };

  const setField = (field: CheckoutField, value: string) => {
    const next = { ...values, [field]: value };
    setValues(next);
    if (touched[field] || errors[field]) validateField(field, next);
  };

  const onBlur = (field: CheckoutField) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    validateField(field);
  };

  const describeIssue = (issue: StockIssue) => {
    const product = useProductStore.getState().products.find((p) => p.id === issue.productId);
    const name = product ? l(product.name) : issue.productId;
    return issue.reason === "unavailable"
      ? t("checkout.stockIssueUnavailable", { name, size: issue.size })
      : t("checkout.stockIssueInsufficient", { name, size: issue.size, count: issue.available });
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);
    setStockMessages([]);

    const parsed = checkoutSchema.safeParse(values);
    if (!parsed.success) {
      const fieldErrors = toFieldErrors<CheckoutField>(parsed.error);
      setErrors(fieldErrors);
      setTouched({ fullName: true, phone: true, city: true, otherCity: true, address: true, notes: true });
      setFormError(t("checkout.fixErrors"));
      const firstField = Object.keys(fieldErrors)[0];
      if (firstField) formRef.current?.querySelector<HTMLElement>(`[name="${firstField}"]`)?.focus();
      return;
    }

    setSubmitting(true);
    const data = parsed.data;
    const result = await placeOrder({
      items: cartItems,
      discountCode,
      locale,
      customer: {
        fullName: data.fullName,
        phone: data.phone,
        city: data.city === OTHER_CITY ? (data.otherCity ?? "") : data.city,
        address: data.address,
        notes: data.notes ?? "",
      },
    });

    if (result.ok) {
      setPlaced(true);
      useOrderStore.getState().add(result.order);
      await Promise.all([useProductStore.getState().load(true), useDiscountStore.getState().load(true)]);
      router.push(`/order/${result.order.id}`);
      clearCart();
      return;
    }

    setSubmitting(false);
    if (result.reason === "stock") {
      // Sync the cart with real stock so the customer can review and resubmit.
      await useProductStore.getState().load(true);
      setStockMessages(result.issues.map(describeIssue));
      const issueMap = new Map(result.issues.map((i) => [`${i.productId}::${i.size}`, i]));
      replaceItems(
        cartItems.flatMap((item) => {
          const issue = issueMap.get(`${item.productId}::${item.size}`);
          if (!issue) return [item];
          if (issue.available <= 0) return [];
          return [{ ...item, quantity: issue.available }];
        }),
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (result.reason === "storage") {
      setFormError(t("checkout.storageError"));
    } else {
      setFormError(t("checkout.genericError"));
    }
  };

  if (!hydrated || !productsReady || placed) return <CheckoutSkeleton />;

  if (summary.lines.length === 0 && stockMessages.length === 0) {
    return (
      <div className="pt-header">
        <EmptyState
          icon={ShoppingBag}
          message={t("checkout.emptyCart")}
          className="min-h-[60vh]"
          action={
            <Link href="/shop" className={buttonClasses("primary")}>
              {t("checkout.emptyCartCta")}
            </Link>
          }
        />
      </div>
    );
  }

  const err = (field: CheckoutField) => (errors[field] ? t(errors[field]!) : undefined);
  const cityOptions = [
    ...MOROCCAN_CITIES.map((c) => ({ value: c, label: c })),
    { value: OTHER_CITY, label: t("checkout.otherCity") },
  ];

  return (
    <div className="mx-auto max-w-site px-6 pb-24 pt-[calc(theme(spacing.header)+3rem)] lg:px-10">
      <h1 className="mb-10 text-4xl font-semibold uppercase tracking-tight text-fg sm:text-6xl">{t("checkout.title")}</h1>

      {stockMessages.length > 0 && (
        <div role="alert" className="mb-8 flex gap-3 border border-danger p-4 text-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" strokeWidth={1.5} aria-hidden />
          <div className="flex flex-col gap-2">
            <p className="text-fg">{t("checkout.stockChanged")}</p>
            <ul className="flex flex-col gap-1 text-muted">
              {stockMessages.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="grid gap-10 lg:grid-cols-[1fr_26rem] xl:gap-20">
        <div className="order-1 lg:order-2">
          <OrderSummary summary={summary} />
        </div>

        <form ref={formRef} onSubmit={onSubmit} noValidate className="order-2 flex flex-col gap-10 lg:order-1">
          <fieldset className="flex flex-col gap-6">
            <legend className="mb-6 text-xs uppercase tracking-label text-fg">{t("checkout.contact")}</legend>

            <Field id="fullName" label={t("checkout.fullName")} error={err("fullName")}>
              <Input
                id="fullName"
                name="fullName"
                autoComplete="name"
                placeholder={t("checkout.fullNamePlaceholder")}
                value={values.fullName}
                onChange={(e) => setField("fullName", e.target.value)}
                onBlur={() => onBlur("fullName")}
                invalid={!!errors.fullName}
                aria-describedby={describedBy("fullName", err("fullName"))}
                aria-required
              />
            </Field>

            <Field id="phone" label={t("checkout.phone")} error={err("phone")} hint={t("checkout.phoneHint")}>
              <Input
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                dir="ltr"
                placeholder={t("checkout.phonePlaceholder")}
                value={values.phone}
                onChange={(e) => setField("phone", e.target.value)}
                onBlur={() => onBlur("phone")}
                invalid={!!errors.phone}
                aria-describedby={describedBy("phone", err("phone"), t("checkout.phoneHint"))}
                aria-required
                className="rtl:text-right"
              />
            </Field>

            <div className="grid gap-6 sm:grid-cols-2">
              <Field id="city" label={t("checkout.city")} error={err("city")} className={values.city === OTHER_CITY ? "" : "sm:col-span-2"}>
                <Select
                  id="city"
                  name="city"
                  autoComplete="address-level2"
                  placeholder={t("checkout.cityPlaceholder")}
                  options={cityOptions}
                  value={values.city}
                  onChange={(e) => {
                    setField("city", e.target.value);
                    setTouched((p) => ({ ...p, city: true }));
                    validateField("city", { ...values, city: e.target.value });
                  }}
                  onBlur={() => onBlur("city")}
                  invalid={!!errors.city}
                  aria-describedby={describedBy("city", err("city"))}
                  aria-required
                />
              </Field>
              {values.city === OTHER_CITY && (
                <Field id="otherCity" label={t("checkout.otherCityName")} error={err("otherCity")}>
                  <Input
                    id="otherCity"
                    name="otherCity"
                    autoComplete="address-level2"
                    placeholder={t("checkout.otherCityPlaceholder")}
                    value={values.otherCity}
                    onChange={(e) => setField("otherCity", e.target.value)}
                    onBlur={() => onBlur("otherCity")}
                    invalid={!!errors.otherCity}
                    aria-describedby={describedBy("otherCity", err("otherCity"))}
                    aria-required
                  />
                </Field>
              )}
            </div>

            <Field id="address" label={t("checkout.address")} error={err("address")}>
              <Textarea
                id="address"
                name="address"
                autoComplete="street-address"
                rows={2}
                placeholder={t("checkout.addressPlaceholder")}
                value={values.address}
                onChange={(e) => setField("address", e.target.value)}
                onBlur={() => onBlur("address")}
                invalid={!!errors.address}
                aria-describedby={describedBy("address", err("address"))}
                aria-required
              />
            </Field>

            <Field id="notes" label={t("checkout.notes")} optionalLabel={t("common.optional")} error={err("notes")}>
              <Textarea
                id="notes"
                name="notes"
                rows={3}
                placeholder={t("checkout.notesPlaceholder")}
                value={values.notes}
                onChange={(e) => setField("notes", e.target.value)}
                onBlur={() => onBlur("notes")}
                invalid={!!errors.notes}
                aria-describedby={describedBy("notes", err("notes"))}
                maxLength={500}
              />
            </Field>
          </fieldset>

          <fieldset className="flex flex-col gap-4">
            <legend className="mb-4 text-xs uppercase tracking-label text-fg">{t("checkout.payment")}</legend>
            <div className="flex items-start gap-4 border border-fg p-5">
              <span aria-hidden className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-fg">
                <span className="h-2 w-2 rounded-full bg-fg" />
              </span>
              <div className="flex flex-1 flex-col gap-1">
                <span className="text-sm text-fg">{t("checkout.cod")}</span>
                <span className="text-xs text-muted">{t("checkout.codDescription")}</span>
              </div>
              <Banknote className="h-5 w-5 text-muted" strokeWidth={1.5} aria-hidden />
            </div>
          </fieldset>

          <div className="flex flex-col gap-4">
            {formError && (
              <p role="alert" className="text-sm text-danger">
                {formError}
              </p>
            )}
            <Button type="submit" size="lg" fullWidth disabled={submitting || summary.hasIssues} aria-busy={submitting}>
              <Lock className="h-4 w-4" strokeWidth={1.5} aria-hidden />
              {submitting ? t("checkout.placing") : t("checkout.placeOrder")}
            </Button>
            {summary.hasIssues && <p className="text-xs text-danger">{t("cart.fixCart")}</p>}
            <p className="text-xs leading-relaxed text-muted">{t("checkout.terms")}</p>
          </div>
        </form>
      </div>
    </div>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="mx-auto max-w-site px-6 pb-24 pt-[calc(theme(spacing.header)+3rem)] lg:px-10" aria-busy="true">
      <Skeleton className="mb-10 h-12 w-64" />
      <div className="grid gap-10 lg:grid-cols-[1fr_26rem] xl:gap-20">
        <div className="flex flex-col gap-6">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-12 w-full" />
            </div>
          ))}
        </div>
        <div className="hidden border border-line p-8 lg:block">
          <SkeletonText lines={6} />
        </div>
      </div>
    </div>
  );
}
