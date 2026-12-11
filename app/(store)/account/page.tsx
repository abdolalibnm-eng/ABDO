import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountView } from "@/components/account/AccountView";
import { getServerT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerT();
  return { title: t("account.title"), robots: { index: false, follow: false } };
}

export default function Page() {
  return (
    <Suspense>
      <AccountView />
    </Suspense>
  );
}
