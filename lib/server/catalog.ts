import "server-only";
import { cache } from "react";
import { PRODUCT_SELECT, toProduct } from "@/lib/repositories/supabase/mappers";
import { getPublicServerSupabase } from "@/lib/supabase/server";
import type { Product } from "@/types";

/**
 * Public catalog reads for server rendering (metadata, JSON-LD, sitemap).
 * Uses the anon key without a session, so RLS returns active products only.
 * Failures return empty results: SEO extras must never break a page.
 */
export const getPublicProduct = cache(async (slug: string): Promise<Product | null> => {
  const supabase = getPublicServerSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.from("products").select(PRODUCT_SELECT).eq("slug", slug).maybeSingle();
  return error || !data ? null : toProduct(data);
});

export async function listPublicProducts(): Promise<Product[]> {
  const supabase = getPublicServerSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase.from("products").select(PRODUCT_SELECT).order("created_at", { ascending: false });
  return error || !data ? [] : data.map(toProduct);
}
