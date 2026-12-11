import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCallback } from "@/components/auth/AuthCallback";
import { getServerT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerT();
  return { title: t("auth.callback.working"), robots: { index: false, follow: false } };
}

export default function Page() {
  return (
    <Suspense>
      <AuthCallback />
    </Suspense>
  );
}
