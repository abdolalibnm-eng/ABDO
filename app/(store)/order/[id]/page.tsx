import type { Metadata } from "next";
import { OrderReceipt } from "@/components/order/OrderReceipt";
import { getServerT } from "@/lib/i18n/server";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const { t } = await getServerT();
  return { title: `${t("order.title")} ${decodeURIComponent(id)}`, robots: { index: false, follow: false } };
}

export default async function OrderPage({ params }: PageProps) {
  const { id } = await params;
  return <OrderReceipt id={decodeURIComponent(id)} />;
}
