import type { Metadata } from "next";
import { CheckoutView } from "@/components/checkout/CheckoutView";
import { getServerT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerT();
  return { title: t("checkout.title"), robots: { index: false, follow: false } };
}

export default function CheckoutPage() {
  return <CheckoutView />;
}
