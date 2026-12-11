"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Ban, ExternalLink, PackageOpen, Pencil, Plus, RotateCcw, Search, Trash2 } from "lucide-react";
import { ProductImage } from "@/components/product/ProductImage";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { RepositoryError } from "@/lib/repositories";
import { useProductStore } from "@/lib/store/productStore";
import { toast } from "@/lib/store/toastStore";
import { formatPrice } from "@/lib/utils/format";
import { matchesQuery } from "@/lib/utils/search";
import { emptyStock, isSoldOut, totalStock } from "@/lib/utils/stock";
import { cn } from "@/lib/utils/cn";
import { SIZES, type Product } from "@/types";
import { AdminPageHeader } from "./AdminPageHeader";
import { ProductFormModal } from "./ProductForm";

export function ProductsAdmin() {
  const { t, l, locale } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const products = useProductStore((s) => s.products);
  const ready = useProductStore((s) => s.status === "ready");
  const remove = useProductStore((s) => s.remove);
  const setStock = useProductStore((s) => s.setStock);

  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [restocking, setRestocking] = useState<Product | null>(null);
  const [restockAmount, setRestockAmount] = useState("5");

  // ?edit=<id> deep link (from the dashboard low-stock list).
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
        .filter((p) => matchesQuery(p, query, [t(`categories.${p.category}`), p.slug]))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [products, query, t],
  );

  const handleError = (error: unknown) => {
    toast(
      error instanceof RepositoryError && error.code === "forbidden" ? t("admin.saveFailedForbidden") : t("checkout.genericError"),
      { variant: "error" },
    );
  };

  const markSoldOut = async (product: Product) => {
    try {
      await setStock(product.id, emptyStock());
      toast(t("admin.productsPage.soldOutDone", { name: l(product.name) }), { variant: "success" });
    } catch (e) {
      handleError(e);
    }
  };

  const confirmRestock = async () => {
    if (!restocking) return;
    const amount = Math.max(0, Math.round(Number(restockAmount) || 0));
    const stock = { ...restocking.stock };
    for (const size of SIZES) stock[size] += amount;
    try {
      await setStock(restocking.id, stock);
      toast(t("admin.productsPage.restocked", { name: l(restocking.name) }), { variant: "success" });
      setRestocking(null);
    } catch (e) {
      handleError(e);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await remove(deleting.id);
      toast(t("admin.productsPage.deleted"), { variant: "success" });
    } catch (e) {
      handleError(e);
    }
    setDeleting(null);
  };

  return (
    <>
      <AdminPageHeader
        title={t("admin.productsPage.title")}
        meta={ready ? t("admin.productsPage.count", { count: products.length }) : undefined}
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            {t("admin.productsPage.add")}
          </Button>
        }
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" strokeWidth={1.5} aria-hidden />
        <Input
          type="search"
          aria-label={t("admin.productsPage.search")}
          placeholder={t("admin.productsPage.search")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="ps-11"
        />
      </div>

      {!ready ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={PackageOpen}
          message={t("admin.productsPage.empty")}
          action={<Button onClick={() => setCreating(true)}>{t("admin.productsPage.emptyCta")}</Button>}
        />
      ) : (
        <ul className="flex flex-col divide-y divide-line border-y border-line">
          {filtered.map((product) => {
            const soldOut = isSoldOut(product);
            const name = l(product.name);
            return (
              <li key={product.id} className="grid grid-cols-[3.5rem_1fr] gap-4 py-4 md:grid-cols-[3.5rem_1fr_auto] md:items-center">
                <div className="relative aspect-product w-14 overflow-hidden bg-elevated">
                  <ProductImage src={product.images[0] ?? ""} alt="" sizes="56px" className={cn(!product.isActive && "opacity-40")} />
                </div>
                <div className="flex min-w-0 flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(product.id)}
                      className="link-underline truncate text-start text-sm font-medium text-fg"
                    >
                      {name}
                    </button>
                    {!product.isActive && <Badge variant="muted">{t("admin.productsPage.hidden")}</Badge>}
                    {product.isFeatured && <Badge variant="outline">{t("admin.productsPage.featured")}</Badge>}
                    {soldOut && <Badge variant="danger">{t("product.soldOut")}</Badge>}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                    <span>{t(`categories.${product.category}`)}</span>
                    <span className="tabular-nums text-fg">{formatPrice(product.price, locale)}</span>
                    <span className="flex gap-2 tabular-nums" aria-label={t("admin.productsPage.stock")}>
                      {SIZES.map((s) => (
                        <span key={s} className={cn(product.stock[s] === 0 ? "text-danger" : product.stock[s] <= 2 ? "text-fg" : "")}>
                          {s}:{product.stock[s]}
                        </span>
                      ))}
                      <span className="text-fg">= {totalStock(product)}</span>
                    </span>
                  </div>
                </div>
                <div className="col-span-2 flex flex-wrap gap-1 md:col-span-1 md:justify-end">
                  {soldOut ? (
                    <Button size="sm" variant="secondary" onClick={() => setRestocking(product)}>
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                      {t("admin.productsPage.restock")}
                    </Button>
                  ) : (
                    <>
                      <Button size="sm" variant="ghost" onClick={() => setRestocking(product)}>
                        <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                        {t("admin.productsPage.restock")}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => void markSoldOut(product)}>
                        <Ban className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                        {t("admin.productsPage.markSoldOut")}
                      </Button>
                    </>
                  )}
                  <Link
                    href={`/product/${product.slug}`}
                    target="_blank"
                    aria-label={t("admin.productsPage.viewInStore")}
                    className="flex h-9 w-9 items-center justify-center text-muted hover:text-fg"
                  >
                    <ExternalLink className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                  </Link>
                  <button
                    type="button"
                    onClick={() => openEdit(product.id)}
                    aria-label={t("admin.productsPage.editLabel", { name })}
                    className="flex h-9 w-9 items-center justify-center text-muted hover:text-fg"
                  >
                    <Pencil className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(product)}
                    aria-label={t("admin.productsPage.deleteLabel", { name })}
                    className="flex h-9 w-9 items-center justify-center text-muted hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ProductFormModal open={formOpen} product={editing} onClose={closeForm} />

      <ConfirmDialog
        open={deleting !== null}
        title={t("admin.productsPage.deleteTitle")}
        body={t("admin.productsPage.deleteBody", { name: deleting ? l(deleting.name) : "" })}
        confirmLabel={t("common.delete")}
        cancelLabel={t("common.cancel")}
        closeLabel={t("common.close")}
        destructive
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleting(null)}
      />

      <Modal
        open={restocking !== null}
        onClose={() => setRestocking(null)}
        title={t("admin.productsPage.restock")}
        description={restocking ? l(restocking.name) : undefined}
        closeLabel={t("common.close")}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRestocking(null)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={() => void confirmRestock()}>{t("admin.productsPage.restockConfirm")}</Button>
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
            min={0}
            value={restockAmount}
            onChange={(e) => setRestockAmount(e.target.value)}
          />
        </div>
      </Modal>
    </>
  );
}
