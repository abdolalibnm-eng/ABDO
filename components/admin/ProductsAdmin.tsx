"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Ban,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  History,
  PackageOpen,
  Pencil,
  Percent,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { ProductImage } from "@/components/product/ProductImage";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { RepositoryError } from "@/lib/repositories";
import { useProductStore } from "@/lib/store/productStore";
import { toast } from "@/lib/store/toastStore";
import { formatPrice } from "@/lib/utils/format";
import { generateId } from "@/lib/utils/id";
import { matchesQuery } from "@/lib/utils/search";
import { isSoldOut, totalStock } from "@/lib/utils/stock";
import { cn } from "@/lib/utils/cn";
import { CATEGORIES, SIZES, type BulkProductAction, type Category, type Product, type Size } from "@/types";
import { AdminPageHeader } from "./AdminPageHeader";
import { ProductFormModal } from "./ProductForm";
import { BulkPriceModal } from "./products/BulkPriceModal";
import { InlineNumber } from "./products/InlineNumber";
import { PriceHistoryModal } from "./products/PriceHistoryModal";

type StatusFilter = "all" | "active" | "hidden" | "soldOut";
type Pending = { kind: "delete"; ids: string[] } | { kind: "restock"; ids: string[] } | null;

/** First free slug of the form base-copy, base-copy-2, ... */
function copySlug(slug: string, taken: Set<string>): string {
  const base = `${slug.replace(/-copy(-\d+)?$/, "")}-copy`;
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}

export function ProductsAdmin() {
  const { t, l, locale } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const products = useProductStore((s) => s.products);
  const ready = useProductStore((s) => s.status === "ready");
  const save = useProductStore((s) => s.save);
  const removeMany = useProductStore((s) => s.removeMany);
  const setStock = useProductStore((s) => s.setStock);
  const setPrice = useProductStore((s) => s.setPrice);
  const bulkAction = useProductStore((s) => s.bulkAction);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "all">("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [creating, setCreating] = useState(false);
  const [pending, setPending] = useState<Pending>(null);
  const [restockAmount, setRestockAmount] = useState("5");
  const [busy, setBusy] = useState(false);
  const [bulkPriceOpen, setBulkPriceOpen] = useState(false);
  const [historyFor, setHistoryFor] = useState<Product | null>(null);

  // ?edit=<id> deep link (from the dashboard low-stock list, and after duplicating).
  const editId = params.get("edit");
  const editing = editId ? (products.find((p) => p.id === editId) ?? null) : null;
  const formOpen = creating || editing !== null;

  const openEdit = (id: string) => router.replace(`${pathname}?edit=${id}`, { scroll: false });
  const closeForm = () => {
    setCreating(false);
    if (editId) router.replace(pathname, { scroll: false });
  };

  const filtered = useMemo(
    () =>
      products
        .filter((p) => category === "all" || p.category === category)
        .filter((p) =>
          statusFilter === "active" ? p.isActive : statusFilter === "hidden" ? !p.isActive : statusFilter === "soldOut" ? isSoldOut(p) : true,
        )
        .filter((p) => matchesQuery(p, query, [t(`categories.${p.category}`), p.slug]))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [products, query, category, statusFilter, t],
  );

  // Selection only ever contains products that still exist.
  const selectedIds = products.filter((p) => selected.has(p.id)).map((p) => p.id);
  const allFilteredSelected = filtered.length > 0 && filtered.every((p) => selected.has(p.id));

  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAll = () =>
    setSelected((s) => {
      const next = new Set(s);
      if (allFilteredSelected) for (const p of filtered) next.delete(p.id);
      else for (const p of filtered) next.add(p.id);
      return next;
    });

  const fail = (error: unknown) => {
    toast(
      error instanceof RepositoryError && error.code === "forbidden" ? t("admin.saveFailedForbidden") : t("admin.productsPage.actionFailed"),
      { variant: "error" },
    );
  };

  /* Inline edits ---------------------------------------------------- */

  const savePrice = async (product: Product, price: number) => {
    // An old price must stay above the new price, otherwise it is dropped.
    const compareAt = product.compareAtPrice && product.compareAtPrice > price ? product.compareAtPrice : null;
    try {
      await setPrice(product.id, price, compareAt);
      toast(t("admin.productsPage.priceSaved", { name: l(product.name), price: formatPrice(price, locale) }), { variant: "success" });
    } catch (e) {
      fail(e);
      throw e;
    }
  };

  const saveStock = async (product: Product, size: Size, value: number) => {
    try {
      await setStock(product.id, { ...product.stock, [size]: value });
      toast(t("admin.productsPage.stockSaved", { name: l(product.name), size, count: value }), { variant: "success" });
    } catch (e) {
      fail(e);
      throw e;
    }
  };

  /* Row actions ----------------------------------------------------- */

  const runBulk = async (ids: string[], action: BulkProductAction, quantity?: number) => {
    if (ids.length === 0 || busy) return;
    setBusy(true);
    try {
      const count = await bulkAction(ids, action, quantity);
      toast(t(`admin.productsPage.bulkDone.${action}`, { count }), { variant: "success" });
      return true;
    } catch (e) {
      fail(e);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const duplicate = async (product: Product) => {
    if (busy) return;
    setBusy(true);
    try {
      const copy = await save({
        ...product,
        id: generateId("prd"),
        slug: copySlug(product.slug, new Set(products.map((p) => p.slug))),
        name: { en: `${product.name.en} (copy)`, ar: `${product.name.ar} (نسخة)` },
        isActive: false,
        isFeatured: false,
        createdAt: new Date().toISOString(),
      });
      toast(t("admin.productsPage.duplicated", { name: l(product.name) }), { variant: "success" });
      openEdit(copy.id);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const confirmPending = async () => {
    if (!pending || busy) return;
    if (pending.kind === "delete") {
      setBusy(true);
      try {
        await removeMany(pending.ids);
        toast(t("admin.productsPage.deletedCount", { count: pending.ids.length }), { variant: "success" });
        setSelected(new Set());
        setPending(null);
      } catch (e) {
        fail(e);
      } finally {
        setBusy(false);
      }
      return;
    }
    const amount = Math.round(Number(restockAmount));
    if (!Number.isFinite(amount) || amount < 1) return;
    if (await runBulk(pending.ids, "restock", amount)) setPending(null);
  };

  const pendingNames = pending
    ? pending.ids.length === 1
      ? l(products.find((p) => p.id === pending.ids[0])?.name ?? { en: "", ar: "" })
      : t("admin.productsPage.nProducts", { count: pending.ids.length })
    : "";

  const iconButton = "flex h-9 w-9 items-center justify-center text-muted transition-colors hover:text-fg disabled:opacity-40";

  return (
    <>
      <AdminPageHeader
        title={t("admin.productsPage.title")}
        meta={ready ? t("admin.productsPage.count", { count: products.length }) : undefined}
        actions={
          <>
            <Button variant="secondary" onClick={() => setBulkPriceOpen(true)} disabled={!ready || products.length === 0}>
              <Percent className="h-4 w-4" strokeWidth={1.5} aria-hidden />
              {t("admin.bulkPrice.open")}
            </Button>
            <Button onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden />
              {t("admin.productsPage.add")}
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" strokeWidth={1.5} aria-hidden />
          <Input
            type="search"
            aria-label={t("admin.productsPage.search")}
            placeholder={t("admin.productsPage.search")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-11 ps-11"
          />
        </div>
        <Select
          aria-label={t("admin.productsPage.filterCategory")}
          value={category}
          onChange={(e) => setCategory(e.target.value as Category | "all")}
          options={[
            { value: "all", label: t("admin.productsPage.allCategories") },
            ...CATEGORIES.map((c) => ({ value: c, label: t(`categories.${c}`) })),
          ]}
          className="h-11"
          wrapperClassName="sm:w-48"
        />
        <Select
          aria-label={t("admin.productsPage.filterStatus")}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          options={(["all", "active", "hidden", "soldOut"] as const).map((s) => ({ value: s, label: t(`admin.productsPage.statusFilter.${s}`) }))}
          className="h-11"
          wrapperClassName="sm:w-44"
        />
      </div>

      {!ready ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={PackageOpen}
          message={products.length === 0 ? t("admin.productsPage.empty") : t("admin.productsPage.noMatch")}
          action={products.length === 0 ? <Button onClick={() => setCreating(true)}>{t("admin.productsPage.emptyCta")}</Button> : undefined}
        />
      ) : (
        <div className="overflow-x-auto border-y border-line">
          <table className="w-full min-w-[56rem] text-sm">
            <thead className="text-2xs uppercase tracking-label text-muted">
              <tr className="border-b border-line">
                <th scope="col" className="w-10 px-3">
                  <input
                    type="checkbox"
                    aria-label={t("admin.productsPage.selectAll")}
                    checked={allFilteredSelected}
                    onChange={toggleAll}
                    className="h-4 w-4 accent-fg"
                  />
                </th>
                <th scope="col" className="h-11 px-2 text-start font-normal">{t("admin.productsPage.product")}</th>
                <th scope="col" className="h-11 px-2 text-start font-normal">{t("admin.form.price")}</th>
                <th scope="col" className="h-11 px-2 text-start font-normal">
                  {t("admin.productsPage.stock")}
                </th>
                <th scope="col" className="h-11 px-2 text-center font-normal">{t("admin.productsPage.visible")}</th>
                <th scope="col" className="h-11 px-2 text-end font-normal">
                  <span className="sr-only">{t("admin.productsPage.actions")}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((product) => {
                const name = l(product.name);
                const soldOut = isSoldOut(product);
                const isSelected = selected.has(product.id);
                return (
                  <tr key={product.id} className={cn("transition-colors", isSelected && "bg-surface")}>
                    <td className="px-3">
                      <input
                        type="checkbox"
                        aria-label={t("admin.productsPage.select", { name })}
                        checked={isSelected}
                        onChange={() => toggle(product.id)}
                        className="h-4 w-4 accent-fg"
                      />
                    </td>
                    <td className="px-2 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative aspect-product w-11 shrink-0 overflow-hidden bg-elevated">
                          <ProductImage src={product.images[0] ?? ""} alt="" sizes="44px" className={cn(!product.isActive && "opacity-40")} />
                        </div>
                        <div className="flex min-w-0 flex-col gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(product.id)}
                            className="link-underline max-w-64 truncate text-start font-medium text-fg"
                          >
                            {name}
                          </button>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                            <span>{t(`categories.${product.category}`)}</span>
                            {!product.isActive && <Badge variant="muted">{t("admin.productsPage.hidden")}</Badge>}
                            {product.isFeatured && <Badge variant="outline">{t("admin.productsPage.featured")}</Badge>}
                            {soldOut && <Badge variant="danger">{t("product.soldOut")}</Badge>}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-2">
                      <div className="flex flex-col items-start">
                        <InlineNumber
                          value={product.price}
                          display={formatPrice(product.price, locale)}
                          min={1}
                          label={t("admin.productsPage.editPrice", { name })}
                          onSave={(v) => savePrice(product, v)}
                          className="text-fg"
                        />
                        {product.compareAtPrice && (
                          <span className="px-2 text-xs tabular-nums text-muted line-through">
                            {formatPrice(product.compareAtPrice, locale)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2">
                      <div className="flex items-center gap-0.5">
                        {SIZES.map((size) => (
                          <div key={size} className="flex flex-col items-center">
                          <span className="text-[0.625rem] leading-none text-muted" aria-hidden>
                            {size}
                          </span>
                          <InlineNumber
                            value={product.stock[size]}
                            min={0}
                            max={100000}
                            label={t("admin.productsPage.editStock", { name, size })}
                            onSave={(v) => saveStock(product, size, v)}
                            className={cn(
                              "w-10",
                              product.stock[size] === 0 ? "text-danger" : product.stock[size] <= 2 ? "text-fg" : "text-muted",
                            )}
                          />
                          </div>
                        ))}
                        <span className="self-end ps-2 pb-2 text-xs tabular-nums text-fg">= {totalStock(product)}</span>
                      </div>
                    </td>
                    <td className="px-2 text-center">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={product.isActive}
                        aria-label={t("admin.productsPage.toggleVisible", { name })}
                        disabled={busy}
                        onClick={() => void runBulk([product.id], product.isActive ? "hide" : "show")}
                        className={cn(iconButton, "mx-auto", product.isActive ? "text-fg" : "text-muted")}
                      >
                        {product.isActive ? (
                          <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                        ) : (
                          <EyeOff className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                        )}
                      </button>
                    </td>
                    <td className="px-2">
                      <div className="flex justify-end">
                        <button type="button" onClick={() => openEdit(product.id)} aria-label={t("admin.productsPage.editLabel", { name })} title={t("common.edit")} className={iconButton}>
                          <Pencil className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                        </button>
                        <button type="button" disabled={busy} onClick={() => void duplicate(product)} aria-label={t("admin.productsPage.duplicateLabel", { name })} title={t("admin.productsPage.duplicate")} className={iconButton}>
                          <Copy className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                        </button>
                        <button type="button" onClick={() => setHistoryFor(product)} aria-label={t("admin.productsPage.historyLabel", { name })} title={t("admin.priceHistory.title")} className={iconButton}>
                          <History className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                        </button>
                        <Link href={`/product/${product.slug}`} target="_blank" aria-label={t("admin.productsPage.viewInStore")} title={t("admin.productsPage.viewInStore")} className={iconButton}>
                          <ExternalLink className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setPending({ kind: "delete", ids: [product.id] })}
                          aria-label={t("admin.productsPage.deleteLabel", { name })}
                          title={t("common.delete")}
                          className={cn(iconButton, "hover:text-danger")}
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Bulk action bar */}
      {selectedIds.length > 0 && (
        <div
          role="region"
          aria-label={t("admin.productsPage.bulkActions")}
          className="sticky bottom-4 z-20 flex flex-wrap items-center gap-2 border border-line-strong bg-elevated p-3 shadow-lg"
        >
          <span className="px-2 text-xs uppercase tracking-label text-fg">
            {t("admin.productsPage.selectedCount", { count: selectedIds.length })}
          </span>
          <div className="flex flex-1 flex-wrap gap-1">
            <Button size="sm" variant="ghost" onClick={() => setBulkPriceOpen(true)}>
              <Percent className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
              {t("admin.bulkPrice.open")}
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => void runBulk(selectedIds, "sold_out")}>
              <Ban className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
              {t("admin.productsPage.markSoldOut")}
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => setPending({ kind: "restock", ids: selectedIds })}>
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
              {t("admin.productsPage.restock")}
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => void runBulk(selectedIds, "hide")}>
              <EyeOff className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
              {t("admin.productsPage.hide")}
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => void runBulk(selectedIds, "show")}>
              <Eye className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
              {t("admin.productsPage.show")}
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => setPending({ kind: "delete", ids: selectedIds })} className="text-danger hover:text-danger">
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
              {t("common.delete")}
            </Button>
          </div>
          <button type="button" onClick={() => setSelected(new Set())} aria-label={t("admin.productsPage.clearSelection")} className={iconButton}>
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          </button>
        </div>
      )}

      <ProductFormModal open={formOpen} product={editing} onClose={closeForm} />

      <BulkPriceModal
        open={bulkPriceOpen}
        onClose={() => setBulkPriceOpen(false)}
        products={products}
        selectedIds={selectedIds}
      />

      <PriceHistoryModal product={historyFor} onClose={() => setHistoryFor(null)} />

      <ConfirmDialog
        open={pending?.kind === "delete"}
        title={t("admin.productsPage.deleteTitle")}
        body={t("admin.productsPage.deleteBody", { name: pendingNames })}
        confirmLabel={t("common.delete")}
        cancelLabel={t("common.cancel")}
        closeLabel={t("common.close")}
        destructive
        busy={busy}
        onConfirm={() => void confirmPending()}
        onCancel={() => setPending(null)}
      />

      <Modal
        open={pending?.kind === "restock"}
        onClose={() => setPending(null)}
        title={t("admin.productsPage.restock")}
        description={pendingNames}
        closeLabel={t("common.close")}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPending(null)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={() => void confirmPending()} disabled={busy} aria-busy={busy}>
              {t("admin.productsPage.restockConfirm")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-2 p-6">
          <label htmlFor="restock-amount" className="text-2xs uppercase tracking-label text-muted">
            {t("admin.productsPage.restockAmount")}
          </label>
          <Input
            id="restock-amount"
            type="number"
            inputMode="numeric"
            min={1}
            value={restockAmount}
            onChange={(e) => setRestockAmount(e.target.value)}
          />
        </div>
      </Modal>
    </>
  );
}
