import { getSupabase } from "@/lib/supabase/client";
import { PRODUCT_IMAGES_BUCKET, SUPABASE_URL } from "@/lib/supabase/env";
import type { Product, StockBySize } from "@/types";
import { RepositoryError, type ProductRepository } from "../types";
import { check, checkMaybe, toRepositoryError } from "./errors";
import { PRODUCT_SELECT, toProduct } from "./mappers";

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
    await removeFiles(previousPaths.filter((p) => !kept.has(p)));
    return this.getById(id);
  }

  async remove(id: string): Promise<void> {
    const paths = await storagePathsOf(id);
    const { error, count } = await getSupabase().from("products").delete({ count: "exact" }).eq("id", id);
    if (error) throw toRepositoryError(error);
    if (count === 0) throw new RepositoryError("forbidden");
    await removeFiles(paths);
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
