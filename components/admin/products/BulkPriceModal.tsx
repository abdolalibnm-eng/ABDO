"use client";

import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useProductStore } from "@/lib/store/productStore";
import { toast } from "@/lib/store/toastStore";
import { formatPrice } from "@/lib/utils/format";
import { previewPriceChange, type PriceAdjustment } from "@/lib/utils/pricing";
import { cn } from "@/lib/utils/cn";
import { CATEGORIES, type Category, type Product } from "@/types";

type Scope = "selected" | "category" | "all";

interface BulkPriceModalProps {
  open: boolean;
  onClose: () => void;
  products: Product[];
  selectedIds: string[];
}

/** Raise or lower many prices at once, with a live old → new preview before confirming. */
export function BulkPriceModal({ open, onClose, products, selectedIds }: BulkPriceModalProps) {
  const { t } = useTranslation();
  return (
    <Modal open={open} onClose={onClose} size="xl" title={t("admin.bulkPrice.title")} closeLabel={t("common.close")}>
      {open && <BulkPriceForm products={products} selectedIds={selectedIds} onClose={onClose} />}
    </Modal>
  );
}

function BulkPriceForm({ products, selectedIds, onClose }: Omit<BulkPriceModalProps, "open">) {
  const { t, l, locale } = useTranslation();
  const bulkSetPrices = useProductStore((s) => s.bulkSetPrices);
  const [scope, setScope] = useState<Scope>(selectedIds.length > 0 ? "selected" : "all");
  const [category, setCategory] = useState<Category>("tops");
  const [direction, setDirection] = useState<PriceAdjustment["direction"]>("increase");
  const [kind, setKind] = useState<PriceAdjustment["kind"]>("percent");
  const [amount, setAmount] = useState("10");
  const [roundToNine, setRoundToNine] = useState(false);
  const [alsoCompareAt, setAlsoCompareAt] = useState(false);
  const [busy, setBusy] = useState(false);

  const targets = useMemo(() => {
    if (scope === "selected") {
      const ids = new Set(selectedIds);
      return products.filter((p) => ids.has(p.id));
    }
    if (scope === "category") return products.filter((p) => p.category === category);
    return products;
  }, [scope, category, products, selectedIds]);

  const amountNumber = Number(amount);
  const amountValid = amount.trim() !== "" && Number.isFinite(amountNumber) && amountNumber > 0 && (kind === "fixed" || amountNumber < 1000);

  const preview = useMemo(
    () => (amountValid ? previewPriceChange(targets, { direction, kind, amount: amountNumber, roundToNine }, alsoCompareAt) : []),
    [targets, direction, kind, amountNumber, roundToNine, alsoCompareAt, amountValid],
  );
  const invalidRows = preview.filter((r) => r.newPrice === null).length;
  const changes = preview.filter(
    (r) => r.newPrice !== null && (r.newPrice !== r.oldPrice || r.newCompareAt !== r.oldCompareAt),
  );
  const byId = new Map(products.map((p) => [p.id, p]));

  const apply = async () => {
    if (busy || changes.length === 0 || invalidRows > 0) return;
    setBusy(true);
    try {
      const count = await bulkSetPrices(
        changes.map((r) => ({ id: r.id, price: r.newPrice as number, compareAtPrice: r.newCompareAt })),
      );
      toast(t("admin.bulkPrice.done", { count }), { variant: "success" });
      onClose();
    } catch {
      toast(t("admin.bulkPrice.failed"), { variant: "error" });
    } finally {
      setBusy(false);
    }
  };

  const radio = <T extends string>(name: string, value: T, current: T, set: (v: T) => void, label: string) => (
    <label
      className={cn(
        "flex h-11 cursor-pointer items-center gap-2 border px-3 text-sm",
        current === value ? "border-fg text-fg" : "border-line text-muted hover:text-fg",
      )}
    >
      <input type="radio" name={name} value={value} checked={current === value} onChange={() => set(value)} className="accent-fg" />
      {label}
    </label>
  );

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-6 p-6">
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-2xs uppercase tracking-label text-muted">{t("admin.bulkPrice.scope")}</legend>
          <div className="flex flex-wrap gap-2">
            {selectedIds.length > 0 &&
              radio("bp-scope", "selected", scope, setScope, t("admin.bulkPrice.scopeSelected", { count: selectedIds.length }))}
            {radio("bp-scope", "category", scope, setScope, t("admin.bulkPrice.scopeCategory"))}
            {radio("bp-scope", "all", scope, setScope, t("admin.bulkPrice.scopeAll", { count: products.length }))}
          </div>
          {scope === "category" && (
            <Select
              aria-label={t("admin.form.category")}
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              options={CATEGORIES.map((c) => ({ value: c, label: t(`categories.${c}`) }))}
              wrapperClassName="max-w-xs"
            />
          )}
        </fieldset>

        <div className="grid gap-6 sm:grid-cols-3">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-3 text-2xs uppercase tracking-label text-muted">{t("admin.bulkPrice.direction")}</legend>
            <div className="flex gap-2">
              {radio("bp-dir", "increase", direction, setDirection, t("admin.bulkPrice.increase"))}
              {radio("bp-dir", "decrease", direction, setDirection, t("admin.bulkPrice.decrease"))}
            </div>
          </fieldset>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-3 text-2xs uppercase tracking-label text-muted">{t("admin.bulkPrice.by")}</legend>
            <div className="flex gap-2">
              {radio("bp-kind", "percent", kind, setKind, "%")}
              {radio("bp-kind", "fixed", kind, setKind, "MAD")}
            </div>
          </fieldset>
          <Field id="bp-amount" label={kind === "percent" ? t("admin.bulkPrice.amountPercent") : t("admin.bulkPrice.amountFixed")}>
            <Input
              id="bp-amount"
              type="number"
              inputMode="decimal"
              min={0}
              step={kind === "percent" ? 0.5 : 1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              invalid={!amountValid}
              className="h-11"
            />
          </Field>
        </div>

        <div className="flex flex-col gap-2">
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-fg">
            <input type="checkbox" checked={roundToNine} onChange={(e) => setRoundToNine(e.target.checked)} className="h-4 w-4 accent-fg" />
            {t("admin.bulkPrice.roundToNine")}
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-fg">
            <input type="checkbox" checked={alsoCompareAt} onChange={(e) => setAlsoCompareAt(e.target.checked)} className="h-4 w-4 accent-fg" />
            {t("admin.bulkPrice.alsoCompareAt")}
          </label>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-2xs uppercase tracking-label text-muted">
            {t("admin.bulkPrice.preview", { count: changes.length })}
          </p>
          {targets.length === 0 ? (
            <p className="text-sm text-muted">{t("admin.bulkPrice.noProducts")}</p>
          ) : (
            <div className="max-h-80 overflow-auto border border-line">
              <table className="w-full text-sm" aria-label={t("admin.bulkPrice.previewTable")}>
                <thead className="sticky top-0 bg-surface text-2xs uppercase tracking-label text-muted">
                  <tr>
                    <th scope="col" className="h-10 px-3 text-start font-normal">{t("admin.bulkPrice.product")}</th>
                    <th scope="col" className="h-10 px-3 text-end font-normal">{t("admin.bulkPrice.oldPrice")}</th>
                    <th scope="col" className="w-6" aria-hidden />
                    <th scope="col" className="h-10 px-3 text-start font-normal">{t("admin.bulkPrice.newPrice")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {(amountValid ? preview : targets.map((p) => ({ id: p.id, oldPrice: p.price, newPrice: p.price, oldCompareAt: null, newCompareAt: null, compareAtRemoved: false }))).map((row) => {
                    const product = byId.get(row.id);
                    return (
                      <tr key={row.id}>
                        <td className="max-w-56 truncate px-3 py-2 text-fg">{product ? l(product.name) : row.id}</td>
                        <td className="px-3 py-2 text-end tabular-nums text-muted">
                          {formatPrice(row.oldPrice, locale)}
                          {row.oldCompareAt !== null && (
                            <span className="ms-2 text-xs line-through">{formatPrice(row.oldCompareAt, locale)}</span>
                          )}
                        </td>
                        <td className="text-muted" aria-hidden>
                          <ArrowRight className="rtl-flip h-3.5 w-3.5" strokeWidth={1.5} />
                        </td>
                        <td className="px-3 py-2 tabular-nums">
                          {row.newPrice === null ? (
                            <span className="text-danger">{t("admin.bulkPrice.invalid")}</span>
                          ) : (
                            <span className={cn(row.newPrice !== row.oldPrice ? "font-medium text-fg" : "text-muted")}>
                              {formatPrice(row.newPrice, locale)}
                            </span>
                          )}
                          {row.newCompareAt !== null && (
                            <span className="ms-2 text-xs text-muted line-through">{formatPrice(row.newCompareAt, locale)}</span>
                          )}
                          {row.compareAtRemoved && (
                            <span className="ms-2 text-xs text-muted">{t("admin.bulkPrice.compareAtRemoved")}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {invalidRows > 0 && (
            <p role="alert" className="text-xs text-danger">
              {t("admin.bulkPrice.invalidRows", { count: invalidRows })}
            </p>
          )}
        </div>
      </div>

      <div className="sticky bottom-0 flex justify-end gap-3 border-t border-line bg-surface p-4">
        <Button variant="ghost" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button onClick={() => void apply()} disabled={busy || changes.length === 0 || invalidRows > 0 || !amountValid} aria-busy={busy}>
          {t("admin.bulkPrice.apply", { count: changes.length })}
        </Button>
      </div>
    </div>
  );
}
