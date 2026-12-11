"use client";

import { useId, useState, type FormEvent } from "react";
import { Percent, Plus, Tag, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, describedBy } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { RepositoryError } from "@/lib/repositories";
import { useDiscountStore } from "@/lib/store/discountStore";
import { toast } from "@/lib/store/toastStore";
import { formatPrice } from "@/lib/utils/format";
import { discountFormSchema, toFieldErrors } from "@/lib/utils/validation";
import type { DiscountCode, DiscountType } from "@/types";
import { AdminPageHeader } from "./AdminPageHeader";

type DiscountField = "code" | "type" | "value" | "minOrder";

export function DiscountsAdmin() {
  const { t, locale } = useTranslation();
  const id = useId();
  const discounts = useDiscountStore((s) => s.discounts);
  const ready = useDiscountStore((s) => s.status === "ready");
  const save = useDiscountStore((s) => s.save);
  const toggle = useDiscountStore((s) => s.toggle);
  const remove = useDiscountStore((s) => s.remove);

  const [code, setCode] = useState("");
  const [type, setType] = useState<DiscountType>("percent");
  const [value, setValue] = useState("");
  const [minOrder, setMinOrder] = useState("");
  const [errors, setErrors] = useState<Partial<Record<DiscountField, TranslationKey>>>({});
  const [deleting, setDeleting] = useState<DiscountCode | null>(null);

  const err = (f: DiscountField) => (errors[f] ? t(errors[f]!) : undefined);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const parsed = discountFormSchema.safeParse({
      code,
      type,
      value: value === "" ? Number.NaN : Number(value),
      minOrder: minOrder === "" ? undefined : Number(minOrder),
    });
    const nextErrors = parsed.success ? {} : toFieldErrors<DiscountField>(parsed.error);
    if (parsed.success && discounts.some((d) => d.code === parsed.data.code)) nextErrors.code = "validation.codeTaken";
    setErrors(nextErrors);
    if (!parsed.success || Object.keys(nextErrors).length > 0) return;

    try {
      await save({ ...parsed.data, isActive: true, usageCount: 0, createdAt: new Date().toISOString() }, true);
      toast(t("admin.discountsPage.created", { code: parsed.data.code }), { variant: "success" });
      setCode("");
      setValue("");
      setMinOrder("");
    } catch (e) {
      if (e instanceof RepositoryError && e.code === "conflict") {
        setErrors({ code: "validation.codeTaken" });
        return;
      }
      toast(
        e instanceof RepositoryError && e.code === "forbidden" ? t("admin.saveFailedForbidden") : t("checkout.genericError"),
        { variant: "error" },
      );
    }
  };

  const describeValue = (d: DiscountCode) =>
    d.type === "percent"
      ? t("admin.discountsPage.valuePercent", { value: d.value })
      : t("admin.discountsPage.valueFixed", { value: formatPrice(d.value, locale) });

  return (
    <>
      <AdminPageHeader
        title={t("admin.discountsPage.title")}
        meta={ready ? t("admin.discountsPage.count", { count: discounts.length }) : undefined}
      />

      <section aria-labelledby={`${id}-new`} className="border border-line bg-surface p-5 sm:p-6">
        <h2 id={`${id}-new`} className="mb-5 text-2xs uppercase tracking-label text-muted">
          {t("admin.discountsPage.new")}
        </h2>
        <form onSubmit={onSubmit} noValidate className="grid gap-5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_8rem_10rem_auto] lg:items-start">
          <Field id={`${id}-code`} label={t("admin.discountsPage.code")} error={err("code")}>
            <Input
              id={`${id}-code`}
              dir="ltr"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="SUMMER15"
              autoCapitalize="characters"
              invalid={!!errors.code}
              aria-describedby={describedBy(`${id}-code`, err("code"))}
              className="uppercase"
            />
          </Field>
          <Field id={`${id}-type`} label={t("admin.discountsPage.type")}>
            <Select
              id={`${id}-type`}
              value={type}
              onChange={(e) => setType(e.target.value as DiscountType)}
              options={[
                { value: "percent", label: t("admin.discountsPage.percent") },
                { value: "fixed", label: t("admin.discountsPage.fixed") },
              ]}
            />
          </Field>
          <Field id={`${id}-value`} label={t("admin.discountsPage.value")} error={err("value")}>
            <Input
              id={`${id}-value`}
              type="number"
              inputMode="numeric"
              min={1}
              max={type === "percent" ? 100 : undefined}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              invalid={!!errors.value}
              aria-describedby={describedBy(`${id}-value`, err("value"))}
            />
          </Field>
          <Field
            id={`${id}-min`}
            label={t("admin.discountsPage.minOrder")}
            error={err("minOrder")}
            hint={t("admin.discountsPage.minOrderHint")}
          >
            <Input
              id={`${id}-min`}
              type="number"
              inputMode="numeric"
              min={1}
              value={minOrder}
              onChange={(e) => setMinOrder(e.target.value)}
              invalid={!!errors.minOrder}
              aria-describedby={describedBy(`${id}-min`, err("minOrder"), "hint")}
            />
          </Field>
          <Button type="submit" className="sm:col-span-2 lg:col-span-1 lg:mt-6">
            <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            {t("admin.discountsPage.create")}
          </Button>
        </form>
      </section>

      {!ready ? (
        <Skeleton className="h-40" />
      ) : discounts.length === 0 ? (
        <EmptyState icon={Tag} message={t("admin.discountsPage.empty")} />
      ) : (
        <ul className="flex flex-col divide-y divide-line border-y border-line">
          {discounts.map((d) => (
            <li key={d.code} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4">
              <div className="flex min-w-40 flex-1 items-center gap-3">
                <Percent className="h-4 w-4 text-muted" strokeWidth={1.5} aria-hidden />
                <span className="font-medium tracking-label text-fg" dir="ltr">
                  {d.code}
                </span>
                <Badge variant={d.isActive ? "outline" : "muted"}>
                  {d.isActive ? t("admin.discountsPage.active") : t("admin.discountsPage.inactive")}
                </Badge>
              </div>
              <span className="text-sm text-fg">{describeValue(d)}</span>
              <span className="text-xs text-muted">
                {d.minOrder
                  ? t("admin.discountsPage.minOrderLabel", { amount: formatPrice(d.minOrder, locale) })
                  : t("admin.discountsPage.noMin")}
              </span>
              <span className="text-xs tabular-nums text-muted">
                {t("admin.discountsPage.usage")}: <span className="text-fg">{d.usageCount}</span>
              </span>
              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="secondary"
                  aria-label={d.isActive ? t("admin.discountsPage.disable", { code: d.code }) : t("admin.discountsPage.enable", { code: d.code })}
                  onClick={async () => {
                    await toggle(d.code);
                    toast(t("admin.discountsPage.toggled", { code: d.code }), { variant: "success" });
                  }}
                >
                  {d.isActive ? t("admin.discountsPage.disableShort") : t("admin.discountsPage.enableShort")}
                </Button>
                <button
                  type="button"
                  onClick={() => setDeleting(d)}
                  aria-label={t("admin.discountsPage.deleteLabel", { code: d.code })}
                  className="flex h-9 w-9 items-center justify-center text-muted hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title={t("admin.discountsPage.deleteTitle")}
        body={t("admin.discountsPage.deleteBody", { code: deleting?.code ?? "" })}
        confirmLabel={t("common.delete")}
        cancelLabel={t("common.cancel")}
        closeLabel={t("common.close")}
        destructive
        onConfirm={async () => {
          if (!deleting) return;
          await remove(deleting.code);
          toast(t("admin.discountsPage.deleted", { code: deleting.code }), { variant: "success" });
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
