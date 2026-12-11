import { getSupabase } from "@/lib/supabase/client";
import { PRODUCT_IMAGES_BUCKET, SUPABASE_URL } from "@/lib/supabase/env";
import type { BulkPriceChange, BulkProductAction, PriceChange, Product, StockBySize } from "@/types";
import { RepositoryError, type ProductRepository } from "../types";
import { check, checkMaybe, toRepositoryError } from "./errors";
import { PRODUCT_SELECT, toPriceChange, toProduct } from "./mappers";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PUBLIC_PREFIX = `${SUPABASE_URL}/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/`;

/** Storage path of an image we uploaded ourselves, or null for external URLs. */
export function storagePathFromUrl(url: string): string | null {
  return url.startsWith(PUBLIC_PREFIX) ? decodeURIComponent(url.slice(PUBLIC_PREFIX.length)) : null;
}

async function storagePathsOf(productId: string): Promise<string[]> {
  const rows = check(
    await getSupabase().from("product_images").select("storage_path").eq("product_id", productId),
  );
  return rows.flatMap((r) => (r.storage_path ? [r.storage_path] : []));
}

/** Paths no product_images row references any more (duplicated products share files). */
async function unusedPaths(paths: string[]): Promise<string[]> {
  if (paths.length === 0) return [];
  const rows = check(await getSupabase().from("product_images").select("storage_path").in("storage_path", paths));
  const used = new Set(rows.map((r) => r.storage_path));
  return paths.filter((p) => !used.has(p));
}

/** Best effort: a leftover file is harmless, a failed save is not. */
async function removeFiles(paths: string[]) {
  if (paths.length === 0) return;
  await getSupabase().storage.from(PRODUCT_IMAGES_BUCKET).remove(paths);
}

export class SupabaseProductRepository implements ProductRepository {
  async list(): Promise<Product[]> {
    const rows = check(
      await getSupabase()
        .from("products")
        .select(PRODUCT_SELECT)
        .order("created_at", { ascending: false }),
    );
    return rows.map(toProduct);
  }

  async getBySlug(slug: string): Promise<Product | null> {
    const row = checkMaybe(await getSupabase().from("products").select(PRODUCT_SELECT).eq("slug", slug).maybeSingle());
    return row ? toProduct(row) : null;
  }

  private async getById(id: string): Promise<Product> {
    const row = checkMaybe(await getSupabase().from("products").select(PRODUCT_SELECT).eq("id", id).maybeSingle());
    if (!row) throw new RepositoryError("not-found");
    return toProduct(row);
  }

  async save(product: Product): Promise<Product> {
    const isExisting = UUID.test(product.id);
    const previousPaths = isExisting ? await storagePathsOf(product.id) : [];

    const id = check(
      await getSupabase().rpc("admin_save_product", {
        p_product: {
          id: isExisting ? product.id : "",
          slug: product.slug,
          name: { ...product.name },
          description: { ...product.description },
          fabric: { ...product.fabric },
          fit: { ...product.fit },
          care: { ...product.care },
          category: product.category,
          price: product.price,
          compare_at_price: product.compareAtPrice ?? null,
          stock_s: product.stock.S,
          stock_m: product.stock.M,
          stock_l: product.stock.L,
          stock_xl: product.stock.XL,
          is_active: product.isActive,
          is_featured: product.isFeatured,
        },
        p_images: product.images.map((url) => ({ url, storage_path: storagePathFromUrl(url) ?? "" })),
      }),
    );

    const kept = new Set(product.images.map(storagePathFromUrl));
    await removeFiles(await unusedPaths(previousPaths.filter((p) => !kept.has(p))));
    return this.getById(id);
  }

  async removeMany(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const orphaned = check(await getSupabase().rpc("admin_delete_products", { p_ids: ids }));
    await removeFiles(orphaned);
  }

  async setStock(id: string, stock: StockBySize): Promise<Product> {
    const row = checkMaybe(
      await getSupabase()
        .from("products")
        .update({ stock_s: stock.S, stock_m: stock.M, stock_l: stock.L, stock_xl: stock.XL })
        .eq("id", id)
        .select(PRODUCT_SELECT)
        .maybeSingle(),
    );
    if (!row) throw new RepositoryError("forbidden");
    return toProduct(row);
  }

  async setPrice(id: string, price: number, compareAtPrice: number | null): Promise<Product> {
    const row = checkMaybe(
      await getSupabase()
        .from("products")
        .update({ price, compare_at_price: compareAtPrice })
        .eq("id", id)
        .select(PRODUCT_SELECT)
        .maybeSingle(),
    );
    if (!row) throw new RepositoryError("forbidden");
    return toProduct(row);
  }

  async bulkSetPrices(changes: BulkPriceChange[]): Promise<number> {
    return check(
      await getSupabase().rpc("admin_bulk_set_prices", {
        p_changes: changes.map((c) => ({ id: c.id, price: c.price, compare_at_price: c.compareAtPrice })),
      }),
    );
  }

  async bulkAction(ids: string[], action: BulkProductAction, quantity = 0): Promise<number> {
    return check(
      await getSupabase().rpc("admin_bulk_products", { p_ids: ids, p_action: action, p_quantity: quantity }),
    );
  }

  async priceHistory(productId: string): Promise<PriceChange[]> {
    const rows = check(
      await getSupabase()
        .from("product_price_history")
        .select("*")
        .eq("product_id", productId)
        .order("changed_at", { ascending: false })
        .limit(100),
    );
    return rows.map(toPriceChange);
  }

  async uploadImage(file: Blob): Promise<string> {
    const isWebp = file.type === "image/webp";
    const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${isWebp ? "webp" : "jpg"}`;
    const bucket = getSupabase().storage.from(PRODUCT_IMAGES_BUCKET);
    const { error } = await bucket.upload(path, file, {
      contentType: isWebp ? "image/webp" : "image/jpeg",
      cacheControl: "31536000",
      upsert: false,
    });
    if (error) throw toRepositoryError(error);
    return bucket.getPublicUrl(path).data.publicUrl;
  }
}
