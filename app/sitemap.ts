import type { MetadataRoute } from "next";
import { STORE_CONFIG } from "@/lib/config";
import { listPublicProducts } from "@/lib/server/catalog";

// Rebuilt at most once an hour so new products appear without a redeploy.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = STORE_CONFIG.siteUrl;
  const products = await listPublicProducts();
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/shop`, changeFrequency: "daily", priority: 0.9 },
    ...products.map((p) => ({
      url: `${base}/product/${p.slug}`,
      lastModified: p.createdAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
