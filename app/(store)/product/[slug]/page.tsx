import type { Metadata } from "next";
import { ProductView } from "@/components/product/ProductView";
import { SEED_PRODUCTS } from "@/data/seed";
import { STORE_CONFIG } from "@/lib/config";
import { getServerLocale } from "@/lib/i18n/server";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Catalog data lives client-side (LocalStorage), so server metadata is built
 * from the seed catalog. Once on Supabase, fetch the product here instead.
 */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getServerLocale();
  const product = SEED_PRODUCTS.find((p) => p.slug === slug);
  if (!product) return { title: STORE_CONFIG.name };
  const title = product.name[locale];
  const description = product.description[locale];
  const image = product.images[0];
  return {
    title,
    description,
    alternates: { canonical: `/product/${slug}` },
    openGraph: {
      type: "website",
      title,
      description,
      url: `/product/${slug}`,
      images: image ? [{ url: image, width: 1200, height: 1600, alt: title }] : undefined,
    },
    twitter: { card: "summary_large_image", title, description, images: image ? [image] : undefined },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  return <ProductView slug={slug} />;
}
