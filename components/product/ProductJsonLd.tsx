"use client";

import { STORE_CONFIG } from "@/lib/config";
import { totalStock } from "@/lib/utils/stock";
import type { Locale, Product } from "@/types";

/** schema.org Product structured data, built from live catalog data. */
export function ProductJsonLd({ product, locale }: { product: Product; locale: Locale }) {
  const url = `${STORE_CONFIG.siteUrl}/product/${product.slug}`;
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name[locale],
    description: product.description[locale],
    image: product.images.filter((i) => i.startsWith("http")),
    sku: product.id,
    category: product.category,
    brand: { "@type": "Brand", name: STORE_CONFIG.name },
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: STORE_CONFIG.currency,
      price: product.price,
      availability:
        totalStock(product) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };
  return (
    <script
      type="application/ld+json"
      // JSON.stringify output is safe here; "<" is escaped to avoid closing the tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
