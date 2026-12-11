"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AlertTriangle, ArrowRight, Banknote, Lock, ShoppingBag, UserRound } from "lucide-react";
import { AddressFields, cityFromForm } from "@/components/account/AddressFields";
import { AddressSummary } from "@/components/account/AddressesTab";
import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, describedBy } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Skeleton, SkeletonText } from "@/components/ui/Skeleton";
import { useCart } from "@/lib/hooks/useCart";
import { useZodForm } from "@/lib/hooks/useZodForm";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { signUp } from "@/lib/services/auth";
import { placeOrder } from "@/lib/services/checkout";
import { useAddressStore } from "@/lib/store/addressStore";
import { useAuthStore } from "@/lib/store/authStore";
import { useCartStore } from "@/lib/store/cartStore";
import { useHydrated } from "@/lib/store/hydrationStore";
import { useProductStore } from "@/lib/store/productStore";
import { toast } from "@/lib/store/toastStore";
import { cn } from "@/lib/utils/cn";
import { formatPhone } from "@/lib/utils/format";
import {
  checkoutContactSchema,
  checkoutSchema,
  formatAddressLine,
  type CheckoutField,
} from "@/lib/utils/validation";
import type { StockIssue } from "@/types";
import { OrderSummary } from "./OrderSummary";

const NEW_ADDRESS = "new";

const EMPTY = {
  fullName: "",
  phone: "",
  email: "",
  createAccount: false,
  password: "",
  label: "",
  city: "",
  otherCity: "",
  neighborhood: "",
  street: "",
  building: "",
  landmark: "",
  deliveryNotes: "",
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

  const authStatus = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const addresses = useAddressStore((s) => s.addresses);
  const addressStatus = useAddressStore((s) => s.status);
  const loadAddresses = useAddressStore((s) => s.load);
  const saveAddress = useAddressStore((s) => s.save);

  const form = useZodForm(checkoutSchema, EMPTY);
  const [guestChosen, setGuestChosen] = useState(false);
  const [addressChoice, setAddressChoice] = useState<string>(NEW_ADDRESS);
  const [saveNewAddress, setSaveNewAddress] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [stockMessages, setStockMessages] = useState<string[]>([]);
  const prefilled = useRef(false);

  const signedIn = authStatus === "signedIn" && user !== null;

  // Signed in: load saved addresses and pre-select the default one.
  useEffect(() => {
    if (signedIn) void loadAddresses();
  }, [signedIn, loadAddresses]);

  useEffect(() => {
    if (addressStatus !== "ready") return;
    const preferred = addresses.find((a) => a.isDefault) ?? addresses[0];
    setAddressChoice((current) =>
      current !== NEW_ADDRESS && addresses.some((a) => a.id === current) ? current : (preferred?.id ?? NEW_ADDRESS),
    );
  }, [addressStatus, addresses]);

  // Signed in: auto-fill name, phone and email once (never overwrite what was typed).
  const { setValues } = form;
  useEffect(() => {
    if (!signedIn || prefilled.current || !profile) return;
    prefilled.current = true;
    setValues((v) => ({
      ...v,
      fullName: v.fullName || profile.fullName,
      phone: v.phone || (profile.phone ? formatPhone(profile.phone) : ""),
      email: v.email || user.email,
    }));
  }, [signedIn, profile, user, setValues]);

  const describeIssue = (issue: StockIssue) => {
    const product = useProductStore.getState().products.find((p) => p.id === issue.productId);
    const name = product ? l(product.name) : issue.productId;
    return issue.reason === "unavailable"
      ? t("checkout.stockIssueUnavailable", { name, size: issue.size })
      : t("checkout.stockIssueInsufficient", { name, size: issue.size, count: issue.available });
  };

  const savedAddress = signedIn ? addresses.find((a) => a.id === addressChoice) : undefined;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);
    setStockMessages([]);

    const data = savedAddress ? form.validate(checkoutContactSchema) : form.validate();
    if (!data) {
      setFormError(t("checkout.fixErrors"));
      return;
    }
    const v = form.values;
    const address = savedAddress
      ? {
          city: savedAddress.city,
          address: formatAddressLine(savedAddress),
          notes: savedAddress.deliveryNotes,
        }
      : {
          city: cityFromForm(v),
          address: formatAddressLine(v),
          notes: v.deliveryNotes,
        };

    setSubmitting(true);

    // Save the new address to the account first (best effort, never blocks the order).
    if (signedIn && !savedAddress && saveNewAddress) {
      await saveAddress({
        label: v.label,
        city: address.city,
        neighborhood: v.neighborhood,
        street: v.street,
        building: v.building,
        landmark: v.landmark,
        deliveryNotes: v.deliveryNotes,
        isDefault: addresses.length === 0,
      }).catch(() => undefined);
    }

    const result = await placeOrder({
      items: cartItems,
      discountCode,
      locale,
      customer: {
        fullName: v.fullName,
        phone: v.phone,
        email: v.email || (signedIn ? user.email : ""),
        ...address,
      },
    });

    if (result.ok) {
      setPlaced(true);
      // Guest asked for an account: create it now that the order is safe.
      if (!signedIn && v.createAccount) {
        const account = await signUp({
          fullName: v.fullName,
          phone: v.phone,
          email: v.email,
          password: v.password,
          next: "/account?tab=orders",
        });
        if (account.ok) toast(t("checkout.accountCreated", { email: v.email }), { variant: "success", duration: 8000 });
        else toast(t("checkout.accountFailed", { reason: t(account.error) }), { variant: "error", duration: 8000 });
      }
      void useProductStore.getState().load(true);
      router.push(`/order/${result.orderId}?t=${result.accessToken}&new=1`);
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
    } else if (result.reason === "invalid") {
      setFormError(t("checkout.invalidError"));
    } else if (result.reason === "network") {
      setFormError(t("checkout.networkError"));
    } else {
      setFormError(t("checkout.genericError"));
    }
  };

  if (!hydrated || !productsReady || placed || authStatus === "loading") return <CheckoutSkeleton />;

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

  const err = (field: CheckoutField) => {
    const key = form.errorKey(field) as TranslationKey | undefined;
    return key ? t(key) : undefined;
  };
  const showForm = signedIn || guestChosen;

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

        <div className="order-2 flex flex-col gap-10 lg:order-1">
          {/* Step 0: guest or account (never a login wall) */}
          {!signedIn && !guestChosen && (
            <section aria-labelledby="checkout-how" className="flex flex-col gap-4">
              <h2 id="checkout-how" className="text-xs uppercase tracking-label text-fg">
                {t("checkout.howTitle")}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setGuestChosen(true)}
                  className="group flex min-h-32 flex-col justify-between gap-4 border border-fg p-5 text-start transition-colors duration-150 hover:bg-surface"
                >
                  <span className="flex items-center justify-between text-sm font-medium uppercase tracking-label text-fg">
                    {t("checkout.guest")}
                    <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={1.5} aria-hidden />
                  </span>
                  <span className="text-xs leading-relaxed text-muted">{t("checkout.guestHint")}</span>
                </button>
                <Link
                  href="/login?next=/checkout"
                  className="group flex min-h-32 flex-col justify-between gap-4 border border-line p-5 transition-colors duration-150 hover:border-fg hover:bg-surface"
                >
                  <span className="flex items-center justify-between text-sm font-medium uppercase tracking-label text-fg">
                    {t("checkout.login")}
                    <UserRound className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                  </span>
                  <span className="text-xs leading-relaxed text-muted">{t("checkout.loginHint")}</span>
                </Link>
              </div>
            </section>
          )}

          {showForm && (
            <form ref={form.formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-10">
              {signedIn ? (
                <p className="flex items-center gap-2 border border-line px-4 py-3 text-xs text-muted">
                  <UserRound className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden />
                  <span dir="auto">{t("checkout.signedInAs", { email: user.email })}</span>
                </p>
              ) : (
                <p className="flex items-center justify-between gap-3 border border-line px-4 py-2 text-xs text-muted">
                  <span>{t("checkout.guest")}</span>
                  <Button variant="link" className="min-h-11 text-xs" onClick={() => setGuestChosen(false)}>
                    {t("checkout.changeMethod")}
                  </Button>
                </p>
              )}

              <fieldset className="flex flex-col gap-6">
                <legend className="mb-6 text-xs uppercase tracking-label text-fg">{t("checkout.contact")}</legend>

                <Field id="fullName" label={t("checkout.fullName")} error={err("fullName")}>
                  <Input
                    id="fullName"
                    name="fullName"
                    autoComplete="name"
                    placeholder={t("checkout.fullNamePlaceholder")}
                    value={form.values.fullName}
                    onChange={(e) => form.setField("fullName", e.target.value)}
                    onBlur={() => form.onBlur("fullName")}
                    invalid={!!err("fullName")}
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
                    value={form.values.phone}
                    onChange={(e) => form.setField("phone", e.target.value)}
                    onBlur={() => form.onBlur("phone")}
                    invalid={!!err("phone")}
                    aria-describedby={describedBy("phone", err("phone"), t("checkout.phoneHint"))}
                    aria-required
                    className="rtl:text-right"
                  />
                </Field>

                {!signedIn && (
                  <>
                    <Field
                      id="email"
                      label={t("checkout.email")}
                      optionalLabel={form.values.createAccount ? undefined : t("common.optional")}
                      error={err("email")}
                      hint={t("checkout.emailHint")}
                    >
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        dir="ltr"
                        placeholder={t("checkout.emailPlaceholder")}
                        value={form.values.email}
                        onChange={(e) => form.setField("email", e.target.value)}
                        onBlur={() => form.onBlur("email")}
                        invalid={!!err("email")}
                        aria-describedby={describedBy("email", err("email"), t("checkout.emailHint"))}
                        className="rtl:text-right"
                      />
                    </Field>

                    <div className="flex flex-col gap-4 border border-line p-4">
                      <label className="flex min-h-11 cursor-pointer items-start gap-3">
                        <input
                          type="checkbox"
                          name="createAccount"
                          checked={form.values.createAccount}
                          onChange={(e) => form.setField("createAccount", e.target.checked)}
                          className="mt-1 h-4 w-4 shrink-0 accent-fg"
                          aria-describedby="createAccount-hint"
                        />
                        <span className="flex flex-col gap-1">
                          <span className="text-sm text-fg">{t("checkout.createAccount")}</span>
                          <span id="createAccount-hint" className="text-xs leading-relaxed text-muted">
                            {t("checkout.createAccountHint")}
                          </span>
                        </span>
                      </label>
                      {form.values.createAccount && (
                        <Field id="password" label={t("checkout.password")} error={err("password")} hint={t("auth.register.passwordHint")}>
                          <PasswordInput
                            id="password"
                            name="password"
                            autoComplete="new-password"
                            showLabel={t("auth.showPassword")}
                            hideLabel={t("auth.hidePassword")}
                            value={form.values.password}
                            onChange={(e) => form.setField("password", e.target.value)}
                            onBlur={() => form.onBlur("password")}
                            invalid={!!err("password")}
                            aria-describedby={describedBy("password", err("password"), t("auth.register.passwordHint"))}
                          />
                          <PasswordStrength password={form.values.password} />
                        </Field>
                      )}
                    </div>
                  </>
                )}
              </fieldset>

              <fieldset className="flex flex-col gap-6">
                <legend className="mb-6 text-xs uppercase tracking-label text-fg">{t("checkout.deliveryAddress")}</legend>

                {signedIn && addressStatus !== "ready" && addressStatus !== "error" && <Skeleton className="h-24 w-full" />}

                {signedIn && addresses.length > 0 && (
                  <div role="radiogroup" aria-label={t("checkout.deliveryAddress")} className="flex flex-col gap-3">
                    {addresses.map((a) => (
                      <AddressOption
                        key={a.id}
                        checked={addressChoice === a.id}
                        onSelect={() => setAddressChoice(a.id)}
                        title={a.label || t("account.addresses.labelFallback")}
                        badge={a.isDefault ? t("account.addresses.default") : undefined}
                      >
                        <AddressSummary address={a} />
                      </AddressOption>
                    ))}
                    <AddressOption
                      checked={addressChoice === NEW_ADDRESS}
                      onSelect={() => setAddressChoice(NEW_ADDRESS)}
                      title={t("checkout.newAddress")}
                    />
                  </div>
                )}

                {!savedAddress && (!signedIn || addressStatus === "ready" || addressStatus === "error") && (
                  <>
                    <AddressFields
                      values={form.values}
                      errorKey={(f) => form.errorKey(f)}
                      setField={(f, v) => form.setField(f, v)}
                      onBlur={(f) => form.onBlur(f)}
                      showLabel={signedIn}
                    />
                    {signedIn && (
                      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-fg">
                        <input
                          type="checkbox"
                          checked={saveNewAddress}
                          onChange={(e) => setSaveNewAddress(e.target.checked)}
                          className="h-4 w-4 accent-fg"
                        />
                        {t("checkout.saveAddress")}
                      </label>
                    )}
                  </>
                )}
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
          )}
        </div>
      </div>
    </div>
  );
}

function AddressOption({
  checked,
  onSelect,
  title,
  badge,
  children,
}: {
  checked: boolean;
  onSelect: () => void;
  title: string;
  badge?: string;
  children?: ReactNode;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-4 border p-4 transition-colors duration-150",
        checked ? "border-fg" : "border-line hover:border-line-strong",
      )}
    >
      <input type="radio" name="savedAddress" checked={checked} onChange={onSelect} className="mt-1 h-4 w-4 shrink-0 accent-fg" />
      <span className="flex flex-1 flex-col gap-2">
        <span className="flex items-center gap-3 text-xs uppercase tracking-label text-fg">
          {title}
          {badge && <Badge variant="outline">{badge}</Badge>}
        </span>
        {children}
      </span>
    </label>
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
