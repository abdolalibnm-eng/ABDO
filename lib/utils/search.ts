import type { Product } from "@/types";

export function normalizeSearch(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ًͯ-ْ]/g, "")
    .toLowerCase()
    .trim();
}

/** Every query word must appear in the name (either language), category or fabric. */
export function matchesQuery(product: Product, query: string, categoryLabels: string[] = []): boolean {
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = normalizeSearch(
    [product.name.en, product.name.ar, product.category, product.fabric.en, ...categoryLabels].join(" "),
  );
  return terms.every((term) => haystack.includes(term));
}
