import type { Metadata } from "next";
import { ProductJsonLd } from "@/components/product/ProductJsonLd";
import { ProductView } from "@/components/product/ProductView";
import { STORE_CONFIG } from "@/lib/config";
import { getServerLocale } from "@/lib/i18n/server";
import { getPublicProduct } from "@/lib/server/catalog";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const [locale, product] = await Promise.all([getServerLocale(), getPublicProduct(slug)]);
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
  const [locale, product] = await Promise.all([getServerLocale(), getPublicProduct(slug)]);
  return (
    <>
      {product && <ProductJsonLd product={product} locale={locale} />}
      <ProductView slug={slug} />
    </>
  );
}
