import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopFallback, ShopView } from "@/components/shop/ShopView";
import { getServerT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerT();
  return {
    title: t("shop.title"),
    description: t("meta.description"),
    alternates: { canonical: "/shop" },
    openGraph: { title: t("shop.title"), description: t("meta.description"), url: "/shop" },
  };
}

export default function ShopPage() {
  return (
    <Suspense fallback={<ShopFallback />}>
      <ShopView />
    </Suspense>
  );
}
