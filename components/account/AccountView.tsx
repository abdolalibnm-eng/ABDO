"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs } from "@/components/ui/Tabs";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { signOut } from "@/lib/services/auth";
import { useAuthStore } from "@/lib/store/authStore";
import { AddressesTab } from "./AddressesTab";
import { OrdersTab } from "./OrdersTab";
import { ProfileTab } from "./ProfileTab";
import { WishlistTab } from "./WishlistTab";

const TABS = ["profile", "addresses", "orders", "wishlist"] as const;
type Tab = (typeof TABS)[number];

export function AccountView() {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const leaving = useRef(false);
  const raw = params.get("tab");
  const tab: Tab = (TABS as readonly string[]).includes(raw ?? "") ? (raw as Tab) : "profile";

  // The account page (only) needs a login; the rest of the store never does.
  useEffect(() => {
    if (status === "guest" && !leaving.current) router.replace(`/login?next=${encodeURIComponent(`${pathname}?tab=${tab}`)}`);
  }, [status, router, pathname, tab]);

  if (status !== "signedIn" || !user) {
    return (
      <div className="mx-auto max-w-site px-6 pb-24 pt-[calc(theme(spacing.header)+3rem)] lg:px-10" aria-busy="true">
        <Skeleton className="mb-10 h-12 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const firstName = (profile?.fullName || user.email).split(" ")[0] ?? "";

  return (
    <div className="mx-auto max-w-site px-6 pb-24 pt-[calc(theme(spacing.header)+3rem)] lg:px-10">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-2xs uppercase tracking-label text-muted">{t("account.title")}</p>
          <h1 className="text-4xl font-semibold uppercase tracking-tight text-fg sm:text-6xl">
            {t("account.greeting", { name: firstName })}
          </h1>
          <p className="text-sm text-muted" dir="auto">
            {t("account.signedInAs", { email: user.email })}
          </p>
        </div>
        <Button
          variant="ghost"
          onClick={async () => {
            leaving.current = true;
            router.push("/");
            await signOut();
          }}
        >
          <LogOut className="rtl-flip h-4 w-4" strokeWidth={1.5} aria-hidden />
          {t("auth.logout")}
        </Button>
      </div>

      <Tabs
        label={t("account.title")}
        value={tab}
        onChange={(id) => router.replace(`${pathname}?tab=${id}`, { scroll: false })}
        listClassName="no-scrollbar overflow-x-auto"
        panelClassName="pt-8 focus-visible:outline-none"
        items={[
          { id: "profile", label: t("account.tabs.profile"), content: tab === "profile" && <ProfileTab /> },
          { id: "addresses", label: t("account.tabs.addresses"), content: tab === "addresses" && <AddressesTab /> },
          { id: "orders", label: t("account.tabs.orders"), content: tab === "orders" && <OrdersTab /> },
          { id: "wishlist", label: t("account.tabs.wishlist"), content: tab === "wishlist" && <WishlistTab /> },
        ]}
      />
    </div>
  );
}
