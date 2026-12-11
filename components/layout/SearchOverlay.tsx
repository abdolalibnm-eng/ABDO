"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Search, SearchX, X } from "lucide-react";
import { Price } from "@/components/product/Price";
import { ProductImage } from "@/components/product/ProductImage";
import { Skeleton } from "@/components/ui/Skeleton";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { useFocusTrap } from "@/lib/hooks/useFocusTrap";
import { usePresence } from "@/lib/hooks/usePresence";
import { useScrollLock } from "@/lib/hooks/useScrollLock";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { selectActiveProducts, useProductStore } from "@/lib/store/productStore";
import { useUiStore } from "@/lib/store/uiStore";
import { matchesQuery } from "@/lib/utils/search";
import { cn } from "@/lib/utils/cn";
import { useShallow } from "zustand/react/shallow";

const MAX_RESULTS = 6;

export function SearchOverlay() {
  const { t, l } = useTranslation();
  const router = useRouter();
  const open = useUiStore((s) => s.searchOpen);
  const setOpen = useUiStore((s) => s.setSearchOpen);
  const products = useProductStore(useShallow(selectActiveProducts));
  const ready = useProductStore((s) => s.status === "ready");

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const debounced = useDebounce(query, 250);
  const { mounted, visible } = usePresence(open, 250);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const close = () => setOpen(false);
  useFocusTrap(panelRef, open && mounted, close, inputRef);
  useScrollLock(open);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveIndex(-1);
    }
  }, [open]);

  const results = useMemo(() => {
    if (!debounced.trim()) return [];
    return products
      .filter((p) => matchesQuery(p, debounced, [t(`categories.${p.category}`)]))
      .slice(0, MAX_RESULTS);
  }, [debounced, products, t]);

  useEffect(() => setActiveIndex(results.length > 0 ? 0 : -1), [results]);

  const pending = query.trim() !== debounced.trim();
  const optionId = (i: number) => `${listId}-opt-${i}`;

  const goTo = (href: string) => {
    close();
    router.push(href);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((i) => (results.length ? (i + 1) % results.length : -1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((i) => (results.length ? (i - 1 + results.length) % results.length : -1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target = results[activeIndex];
      if (target) goTo(`/product/${target.slug}`);
      else if (query.trim()) goTo(`/shop?q=${encodeURIComponent(query.trim())}`);
    }
  };

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50">
      <div
        aria-hidden
        onClick={close}
        className={cn("absolute inset-0 bg-scrim transition-opacity duration-200 ease-out", visible ? "opacity-100" : "opacity-0")}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t("search.title")}
        className={cn(
          "relative border-b border-line bg-bg transition duration-200 ease-out",
          visible ? "translate-y-0 opacity-100" : "-translate-y-4 opacity-0",
        )}
      >
        <div className="mx-auto max-w-3xl px-4 pb-6 sm:px-6">
          <div className="flex h-20 items-center gap-3 border-b border-line-strong">
            <Search className="h-5 w-5 shrink-0 text-muted" strokeWidth={1.5} aria-hidden />
            <input
              ref={inputRef}
              type="search"
              role="combobox"
              aria-label={t("search.label")}
              aria-expanded={results.length > 0}
              aria-controls={listId}
              aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
              aria-autocomplete="list"
              autoComplete="off"
              autoFocus
              spellCheck={false}
              placeholder={t("search.placeholder")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onKeyDown}
              className="h-full flex-1 bg-transparent text-lg text-fg placeholder:text-muted/70 focus:outline-none focus-visible:outline-none sm:text-xl [&::-webkit-search-cancel-button]:hidden"
            />
            <button
              type="button"
              onClick={close}
              aria-label={t("common.close")}
              className="flex h-11 w-11 shrink-0 items-center justify-center text-muted transition-colors hover:text-fg"
            >
              <X className="h-5 w-5" strokeWidth={1.5} aria-hidden />
            </button>
          </div>

          <div className="max-h-[65vh] overflow-y-auto pt-4">
            {!query.trim() && <p className="py-6 text-sm text-muted">{t("search.hint")}</p>}

            {query.trim() && (pending || !ready) && (
              <div className="flex flex-col gap-3" aria-hidden>
                {Array.from({ length: 3 }, (_, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <Skeleton className="h-20 w-[3.75rem]" />
                    <div className="flex flex-1 flex-col gap-2">
                      <Skeleton className="h-3 w-1/2" />
                      <Skeleton className="h-3 w-1/4" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {query.trim() && !pending && ready && results.length === 0 && (
              <div className="flex flex-col items-center gap-5 py-12 text-center">
                <SearchX className="h-8 w-8 text-muted" strokeWidth={1} aria-hidden />
                <p className="text-sm text-muted">{t("search.noResults", { query: debounced.trim() })}</p>
                <Link href="/shop" onClick={close} className="link-underline text-2xs uppercase tracking-label text-fg">
                  {t("search.noResultsCta")}
                </Link>
              </div>
            )}

            {!pending && results.length > 0 && (
              <>
                <p className="sr-only" aria-live="polite">
                  {t("search.results", { count: results.length })}
                </p>
                <ul id={listId} role="listbox" aria-label={t("search.label")} className="flex flex-col">
                  {results.map((product, i) => (
                    <li
                      key={product.id}
                      id={optionId(i)}
                      role="option"
                      aria-selected={i === activeIndex}
                      onMouseEnter={() => setActiveIndex(i)}
                    >
                      <Link
                        href={`/product/${product.slug}`}
                        onClick={close}
                        tabIndex={-1}
                        className={cn(
                          "flex items-center gap-4 px-2 py-2 transition-colors duration-150",
                          i === activeIndex ? "bg-surface" : "hover:bg-surface",
                        )}
                      >
                        <div className="relative aspect-product w-[3.75rem] shrink-0 overflow-hidden bg-surface">
                          <ProductImage src={product.images[0] ?? ""} alt="" sizes="60px" />
                        </div>
                        <div className="flex flex-1 flex-col gap-1">
                          <span className="text-sm text-fg">{l(product.name)}</span>
                          <span className="text-2xs uppercase tracking-label text-muted">
                            {t(`categories.${product.category}`)}
                          </span>
                        </div>
                        <Price price={product.price} compareAtPrice={product.compareAtPrice} className="justify-end" />
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link
                  href={`/shop?q=${encodeURIComponent(debounced.trim())}`}
                  onClick={close}
                  className="mt-4 flex h-11 items-center gap-2 text-2xs uppercase tracking-label text-fg"
                >
                  <span className="link-underline">{t("search.viewAllResults")}</span>
                  <ArrowRight className="rtl-flip h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                </Link>
              </>
            )}
            <p className="mt-6 hidden text-2xs text-muted sm:block">{t("search.keyboardHint")}</p>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
