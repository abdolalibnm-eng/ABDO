"use client";

import Link from "next/link";
import { ArrowUpRight, UserRound } from "lucide-react";
import { Drawer } from "@/components/ui/Drawer";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useAuthStore } from "@/lib/store/authStore";
import { useUiStore } from "@/lib/store/uiStore";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { NAV_CATEGORIES, categoryHref } from "./navLinks";

export function MobileMenu() {
  const { t } = useTranslation();
  const open = useUiStore((s) => s.menuOpen);
  const setOpen = useUiStore((s) => s.setMenuOpen);
  const close = () => setOpen(false);
  const signedIn = useAuthStore((s) => s.status === "signedIn");

  const links = [
    { href: "/", label: t("nav.home") },
    { href: "/shop", label: t("nav.shop") },
    ...NAV_CATEGORIES.map((c) => ({ href: categoryHref(c), label: t(`categories.${c}`) })),
  ];

  return (
    <Drawer open={open} onClose={close} title={t("nav.menu")} closeLabel={t("nav.closeMenu")} side="start">
      <nav aria-label={t("nav.mainNavigation")} className="flex h-full flex-col justify-between p-6">
        <ul className="flex flex-col">
          {links.map((link) => (
            <li key={link.href} className="border-b border-line">
              <Link
                href={link.href}
                onClick={close}
                className="flex h-14 items-center justify-between text-lg font-medium uppercase tracking-tight text-fg"
              >
                {link.label}
                <ArrowUpRight className="rtl-flip h-4 w-4 text-muted" strokeWidth={1.5} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2 pt-8">
          <Link
            href={signedIn ? "/account" : "/login"}
            onClick={close}
            className="flex h-11 items-center gap-3 text-sm text-fg"
          >
            <UserRound className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            {signedIn ? t("nav.account") : t("nav.login")}
          </Link>
          <LanguageSwitcher className="-ms-2" />
        </div>
      </nav>
    </Drawer>
  );
}
