"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowUpRight, ClipboardList, LayoutDashboard, LogOut, Settings, Shirt, Tag, Users } from "lucide-react";
import { ADMIN_BASE } from "@/lib/admin/routes";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { Wordmark } from "@/components/layout/Wordmark";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { signOut } from "@/lib/services/auth";
import { useOrderStore } from "@/lib/store/orderStore";
import { cn } from "@/lib/utils/cn";
import { AdminGate } from "./AdminGate";

const NAV = [
  { href: ADMIN_BASE, key: "admin.overview", icon: LayoutDashboard },
  { href: `${ADMIN_BASE}/products`, key: "admin.products", icon: Shirt },
  { href: `${ADMIN_BASE}/orders`, key: "admin.orders", icon: ClipboardList },
  { href: `${ADMIN_BASE}/customers`, key: "admin.customers", icon: Users },
  { href: `${ADMIN_BASE}/discounts`, key: "admin.discounts", icon: Tag },
  { href: `${ADMIN_BASE}/settings`, key: "admin.settings", icon: Settings },
] as const;

export function AdminShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const router = useRouter();
  const logout = () => {
    router.replace("/");
    void signOut();
  };
  const pendingCount = useOrderStore((s) => s.orders.filter((o) => o.status === "pending").length);

  const isActive = (href: string) => (href === ADMIN_BASE ? pathname === ADMIN_BASE : pathname.startsWith(href));

  return (
    <AdminGate>
      <div className="min-h-screen lg:grid lg:grid-cols-[15rem_1fr]">
        <aside className="hidden border-e border-line lg:block">
          <div className="sticky top-0 flex h-screen flex-col">
            <div className="flex h-16 items-center border-b border-line px-6">
              <Wordmark href={ADMIN_BASE} />
            </div>
            <nav aria-label={t("admin.dashboard")} className="flex-1 p-3">
              <ul className="flex flex-col gap-1">
                {NAV.map(({ href, key, icon: Icon }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={isActive(href) ? "page" : undefined}
                      className={cn(
                        "flex h-11 items-center gap-3 rounded-sm px-3 text-sm transition-colors duration-150",
                        isActive(href) ? "bg-elevated text-fg" : "text-muted hover:bg-surface hover:text-fg",
                      )}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                      <span className="flex-1">{t(key)}</span>
                      {href === `${ADMIN_BASE}/orders` && pendingCount > 0 && (
                        <span className="rounded-sm bg-fg px-1.5 text-2xs font-semibold tabular-nums text-bg">
                          {pendingCount}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="flex flex-col gap-1 border-t border-line p-3">
              <LanguageSwitcher className="px-3 text-muted hover:text-fg" />
              <Link href="/" className="flex h-11 items-center gap-3 px-3 text-sm text-muted hover:text-fg">
                <ArrowUpRight className="rtl-flip h-4 w-4" strokeWidth={1.5} aria-hidden />
                {t("admin.backToStore")}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="flex h-11 items-center gap-3 px-3 text-sm text-muted hover:text-fg"
              >
                <LogOut className="rtl-flip h-4 w-4" strokeWidth={1.5} aria-hidden />
                {t("admin.logout")}
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile top bar */}
        <div className="sticky top-0 z-30 border-b border-line bg-bg lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Wordmark href={ADMIN_BASE} />
            <div className="flex items-center">
              <LanguageSwitcher />
              <Link href="/" aria-label={t("admin.backToStore")} className="flex h-11 w-11 items-center justify-center text-muted">
                <ArrowUpRight className="rtl-flip h-4 w-4" strokeWidth={1.5} aria-hidden />
              </Link>
              <button
                type="button"
                onClick={logout}
                aria-label={t("admin.logout")}
                className="flex h-11 w-11 items-center justify-center text-muted"
              >
                <LogOut className="rtl-flip h-4 w-4" strokeWidth={1.5} aria-hidden />
              </button>
            </div>
          </div>
          <nav aria-label={t("admin.dashboard")} className="no-scrollbar overflow-x-auto border-t border-line">
            <ul className="flex px-2">
              {NAV.map(({ href, key }) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={isActive(href) ? "page" : undefined}
                    className={cn(
                      "flex h-11 items-center whitespace-nowrap border-b px-3 text-2xs uppercase tracking-label",
                      isActive(href) ? "border-fg text-fg" : "border-transparent text-muted",
                    )}
                  >
                    {t(key)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <main id="main" className="min-w-0">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-8 lg:py-10">
            {children}
          </div>
        </main>
      </div>
    </AdminGate>
  );
}
