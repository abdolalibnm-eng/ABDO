import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { isAdminSession } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Control",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export const dynamic = "force-dynamic";

/** Second server-side gate (middleware.ts is the first): non-admins get the normal 404. */
export default async function OwnerLayout({ children }: { children: ReactNode }) {
  const store = await cookies();
  const allowed = await isAdminSession({
    getAll: () => store.getAll(),
    // Server components cannot write cookies; middleware already refreshed the session.
    setAll: () => {},
  }).catch(() => false);
  if (!allowed) notFound();

  return <AdminShell>{children}</AdminShell>;
}
