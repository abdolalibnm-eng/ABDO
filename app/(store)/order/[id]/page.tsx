import type { Metadata } from "next";
import { OrderReceipt } from "@/components/order/OrderReceipt";
import { getServerT } from "@/lib/i18n/server";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string; new?: string }>;
}

export async function generateMetadata({ params }: Pick<PageProps, "params">): Promise<Metadata> {
  const { id } = await params;
  const { t } = await getServerT();
  // The guest token is in the URL: never send it to other sites as a referrer.
  return {
    title: `${t("order.number")} ${decodeURIComponent(id)}`,
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default async function OrderPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { t: token, new: isNew } = await searchParams;
  return <OrderReceipt id={decodeURIComponent(id)} token={token} isNew={isNew === "1"} />;
}
