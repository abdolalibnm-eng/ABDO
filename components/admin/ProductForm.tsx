"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Field, describedBy } from "@/components/ui/Field";
import { Input, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { RepositoryError } from "@/lib/repositories";
import { useProductStore } from "@/lib/store/productStore";
import { toast } from "@/lib/store/toastStore";
import { generateId, slugify } from "@/lib/utils/id";
import { emptyStock } from "@/lib/utils/stock";
import { productFormSchema, toFieldErrors } from "@/lib/utils/validation";
import { CATEGORIES, SIZES, type Category, type LocalizedText, type Product, type Size } from "@/types";
import { ImageInput } from "./ImageInput";

type TextKey = "name" | "description" | "fabric" | "fit" | "care";

interface Draft {
  slug: string;
  slugTouched: boolean;
  name: LocalizedText;
  description: LocalizedText;
  fabric: LocalizedText;
  fit: LocalizedText;
  care: LocalizedText;
  category: Category;
  price: string;
  compareAtPrice: string;
  images: string[];
  stock: Record<Size, string>;
  isActive: boolean;
  isFeatured: boolean;
}

const blank = (): LocalizedText => ({ en: "", ar: "" });

function toDraft(product: Product | null): Draft {
  if (!product) {
    return {
      slug: "",
      slugTouched: false,
      name: blank(),
      description: blank(),
      fabric: blank(),
      fit: blank(),
      care: blank(),
      category: "tops",
      price: "",
      compareAtPrice: "",
      images: [],
      stock: { S: "0", M: "0", L: "0", XL: "0" },
      isActive: true,
      isFeatured: false,
    };
  }
  return {
    slug: product.slug,
    slugTouched: true,
    name: { ...product.name },
    description: { ...product.description },
    fabric: { ...product.fabric },
    fit: { ...product.fit },
    care: { ...product.care },
    category: product.category,
    price: String(product.price),
    compareAtPrice: product.compareAtPrice ? String(product.compareAtPrice) : "",
    images: [...product.images],
    stock: {
      S: String(product.stock.S),
      M: String(product.stock.M),
      L: String(product.stock.L),
      XL: String(product.stock.XL),
    },
    isActive: product.isActive,
    isFeatured: product.isFeatured,
  };
}

const toNumber = (value: string) => (value.trim() === "" ? Number.NaN : Number(value));

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-t border-line pt-6 first:border-t-0 first:pt-0">
      <fieldset className="flex flex-col gap-5">
        <legend className="mb-5 text-2xs uppercase tracking-label text-fg">{title}</legend>
        {children}
      </fieldset>
    </div>
  );
}

interface ProductFormProps {
  open: boolean;
  product: Product | null;
  onClose: () => void;
}

export function ProductFormModal({ open, product, onClose }: ProductFormProps) {
  const { t } = useTranslation();
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={product ? t("admin.productsPage.edit") : t("admin.productsPage.new")}
      closeLabel={t("common.close")}
    >
      {/* Keyed so the draft resets whenever a different product is opened. */}
      {open && <ProductForm key={product?.id ?? "new"} product={product} onDone={onClose} />}
    </Modal>
  );
}

function ProductForm({ product, onDone }: { product: Product | null; onDone: () => void }) {
  const { t } = useTranslation();
  const save = useProductStore((s) => s.save);
  const products = useProductStore((s) => s.products);
  const [draft, setDraft] = useState<Draft>(() => toDraft(product));
  const [errors, setErrors] = useState<Record<string, TranslationKey>>({});
  const [saving, setSaving] = useState(false);

  const err = (path: string) => (errors[path] ? t(errors[path]) : undefined);

  const setText = (key: TextKey, lang: "en" | "ar", value: string) => {
    setDraft((d) => {
      const next = { ...d, [key]: { ...d[key], [lang]: value } };
      if (key === "name" && lang === "en" && !d.slugTouched) next.slug = slugify(value);
      return next;
    });
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const candidate = {
      slug: draft.slug,
      name: draft.name,
      description: draft.description,
      fabric: draft.fabric,
      fit: draft.fit,
      care: draft.care,
      category: draft.category,
      price: toNumber(draft.price),
      compareAtPrice: draft.compareAtPrice.trim() === "" ? undefined : toNumber(draft.compareAtPrice),
      images: draft.images,
      stock: {
        S: toNumber(draft.stock.S),
        M: toNumber(draft.stock.M),
        L: toNumber(draft.stock.L),
        XL: toNumber(draft.stock.XL),
      },
      isActive: draft.isActive,
      isFeatured: draft.isFeatured,
    };

    const parsed = productFormSchema.safeParse(candidate);
    const nextErrors: Record<string, TranslationKey> = parsed.success
      ? {}
      : (toFieldErrors<string>(parsed.error) as Record<string, TranslationKey>);
    if (products.some((p) => p.slug === draft.slug.trim() && p.id !== product?.id)) {
      nextErrors.slug = "validation.slugTaken";
    }
    setErrors(nextErrors);
    if (!parsed.success || Object.keys(nextErrors).length > 0) {
      const first = Object.keys(nextErrors)[0];
      if (first) document.getElementById(`pf-${first.replace(/\./g, "-")}`)?.focus();
      return;
    }

    setSaving(true);
    try {
      const values = parsed.data;
      await save({
        id: product?.id ?? generateId("prd"),
        createdAt: product?.createdAt ?? new Date().toISOString(),
        ...values,
        stock: { ...emptyStock(), ...values.stock },
      });
      toast(t("admin.productsPage.saved"), { variant: "success" });
      onDone();
    } catch (error) {
      if (error instanceof RepositoryError && error.code === "forbidden") {
        toast(t("admin.saveFailedForbidden"), { variant: "error", duration: 6000 });
      } else if (error instanceof RepositoryError && error.code === "conflict") {
        setErrors({ slug: "validation.slugTaken" });
      } else {
        toast(t("checkout.genericError"), { variant: "error" });
      }
    } finally {
      setSaving(false);
    }
  };

  const bilingual = (key: TextKey, labelEn: TranslationKey, labelAr: TranslationKey, multiline = false) => (
    <div className="grid gap-5 sm:grid-cols-2">
      {(["en", "ar"] as const).map((lang) => {
        const id = `pf-${key}-${lang}`;
        const error = err(`${key}.${lang}`);
        const props = {
          id,
          dir: lang === "ar" ? "rtl" : "ltr",
          lang,
          value: draft[key][lang],
          invalid: !!error,
          "aria-describedby": describedBy(id, error),
        } as const;
        return (
          <Field key={lang} id={id} label={t(lang === "en" ? labelEn : labelAr)} error={error}>
            {multiline ? (
              <Textarea {...props} rows={3} onChange={(e) => setText(key, lang, e.target.value)} />
            ) : (
              <Input {...props} onChange={(e) => setText(key, lang, e.target.value)} />
            )}
          </Field>
        );
      })}
    </div>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col">
      <div className="flex flex-col gap-8 p-6">
        <Section title={t("admin.form.basics")}>
          {bilingual("name", "admin.form.nameEn", "admin.form.nameAr")}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              id="pf-slug"
              label={t("admin.form.slug")}
              error={err("slug")}
              hint={t("admin.form.slugHint", { slug: draft.slug || "..." })}
            >
              <Input
                id="pf-slug"
                dir="ltr"
                value={draft.slug}
                onChange={(e) => setDraft((d) => ({ ...d, slug: slugify(e.target.value) || e.target.value.toLowerCase(), slugTouched: true }))}
                invalid={!!errors.slug}
                aria-describedby={describedBy("pf-slug", err("slug"), "hint")}
              />
            </Field>
            <Field id="pf-category" label={t("admin.form.category")}>
              <Select
                id="pf-category"
                value={draft.category}
                onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value as Category }))}
                options={CATEGORIES.map((c) => ({ value: c, label: t(`categories.${c}`) }))}
              />
            </Field>
          </div>
          {bilingual("description", "admin.form.descriptionEn", "admin.form.descriptionAr", true)}
        </Section>

        <Section title={t("admin.form.details")}>
          {bilingual("fabric", "admin.form.fabricEn", "admin.form.fabricAr")}
          {bilingual("fit", "admin.form.fitEn", "admin.form.fitAr")}
          {bilingual("care", "admin.form.careEn", "admin.form.careAr")}
        </Section>

        <Section title={t("admin.form.pricing")}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="pf-price" label={t("admin.form.price")} error={err("price")}>
              <Input
                id="pf-price"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={draft.price}
                onChange={(e) => setDraft((d) => ({ ...d, price: e.target.value }))}
                invalid={!!errors.price}
                aria-describedby={describedBy("pf-price", err("price"))}
              />
            </Field>
            <Field
              id="pf-compareAtPrice"
              label={t("admin.form.compareAt")}
              error={err("compareAtPrice")}
              hint={t("admin.form.compareAtHint")}
            >
              <Input
                id="pf-compareAtPrice"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={draft.compareAtPrice}
                onChange={(e) => setDraft((d) => ({ ...d, compareAtPrice: e.target.value }))}
                invalid={!!errors.compareAtPrice}
                aria-describedby={describedBy("pf-compareAtPrice", err("compareAtPrice"), "hint")}
              />
            </Field>
          </div>
        </Section>

        <Section title={t("admin.form.inventory")}>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
            {SIZES.map((size) => {
              const id = `pf-stock-${size}`;
              const error = err(`stock.${size}`);
              return (
                <Field key={size} id={id} label={size} error={error}>
                  <Input
                    id={id}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={draft.stock[size]}
                    onChange={(e) => setDraft((d) => ({ ...d, stock: { ...d.stock, [size]: e.target.value } }))}
                    invalid={!!error}
                    aria-describedby={describedBy(id, error)}
                  />
                </Field>
              );
            })}
          </div>
        </Section>

        <Section title={t("admin.form.images")}>
          <p className="-mt-2 text-xs text-muted">{t("admin.form.imagesHint")}</p>
          <ImageInput images={draft.images} onChange={(images) => setDraft((d) => ({ ...d, images }))} error={err("images")} />
        </Section>

        <Section title={t("admin.form.visibility")}>
          <div className="flex flex-col divide-y divide-line border-y border-line">
            <Switch
              id="pf-active"
              checked={draft.isActive}
              onChange={(isActive) => setDraft((d) => ({ ...d, isActive }))}
              label={t("admin.form.active")}
              hint={t("admin.form.activeHint")}
            />
            <Switch
              id="pf-featured"
              checked={draft.isFeatured}
              onChange={(isFeatured) => setDraft((d) => ({ ...d, isFeatured }))}
              label={t("admin.form.featured")}
              hint={t("admin.form.featuredHint")}
            />
          </div>
        </Section>
      </div>

      <div className="sticky bottom-0 flex justify-end gap-3 border-t border-line bg-surface p-4">
        <Button variant="ghost" onClick={onDone}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={saving} aria-busy={saving}>
          {product ? t("admin.form.save") : t("admin.form.create")}
        </Button>
      </div>
    </form>
  );
}
