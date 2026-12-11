"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Menu, Search, ShoppingBag, UserRound } from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { selectCartCount, useCartStore } from "@/lib/store/cartStore";
import { useHydrated } from "@/lib/store/hydrationStore";
import { useAuthStore } from "@/lib/store/authStore";
import { useUiStore } from "@/lib/store/uiStore";
import { cn } from "@/lib/utils/cn";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileMenu } from "./MobileMenu";
import { NAV_CATEGORIES, categoryHref } from "./navLinks";
import { Wordmark } from "./Wordmark";
import { AnnouncementBar } from "./AnnouncementBar";

function NavLinks() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const params = useSearchParams();
  const activeCategory = pathname === "/shop" ? params.get("category") : null;
  return (
    <ul className="flex items-center gap-8">
      <li>
        <Link
          href="/shop"
          aria-current={pathname === "/shop" && !activeCategory ? "page" : undefined}
          className="link-underline text-2xs uppercase tracking-label"
        >
          {t("nav.shop")}
        </Link>
      </li>
      {NAV_CATEGORIES.map((c) => (
        <li key={c}>
          <Link
            href={categoryHref(c)}
            aria-current={activeCategory === c ? "page" : undefined}
            className="link-underline text-2xs uppercase tracking-label"
          >
            {t(`categories.${c}`)}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Header() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const hydrated = useHydrated();
  const count = useCartStore(selectCartCount);
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const setSearchOpen = useUiStore((s) => s.setSearchOpen);
  const setMenuOpen = useUiStore((s) => s.setMenuOpen);
  const [scrolled, setScrolled] = useState(false);

  const overHero = pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Cmd/Ctrl+K opens search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSearchOpen]);

  const transparent = overHero && !scrolled;
  const displayCount = hydrated ? count : 0;

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-40 h-header border-b transition-colors duration-300 ease-out",
          transparent ? "border-transparent bg-transparent text-fg" : "border-line bg-bg text-fg",
        )}
      >
        <AnnouncementBar />
        <div className="mx-auto grid h-header-row max-w-site grid-cols-[1fr_auto_1fr] items-center px-2 sm:px-6 lg:px-10">
          <div className="flex items-center">
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center lg:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label={t("nav.openMenu")}
            >
              <Menu className="h-5 w-5" strokeWidth={1.5} aria-hidden />
            </button>
            <nav aria-label={t("nav.mainNavigation")} className="hidden lg:block">
              <Suspense fallback={null}>
                <NavLinks />
              </Suspense>
            </nav>
          </div>

          <Wordmark className="justify-self-center text-[0.8125rem] sm:text-sm" />

          <div className="flex items-center justify-end gap-0 sm:gap-1">
            <LanguageSwitcher className="hidden sm:flex" />
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t("nav.openSearch")}
              className="flex h-11 w-11 items-center justify-center transition-opacity hover:opacity-70"
            >
              <Search className="h-5 w-5" strokeWidth={1.5} aria-hidden />
            </button>
            <AccountLink />
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={t("nav.openCart", { count: displayCount })}
              className="relative flex h-11 w-11 items-center justify-center transition-opacity hover:opacity-70"
            >
              <ShoppingBag className="h-5 w-5" strokeWidth={1.5} aria-hidden />
              {displayCount > 0 && (
                <span
                  aria-hidden
                  key={displayCount}
                  className="absolute end-1 top-1.5 flex h-[1.125rem] min-w-[1.125rem] animate-fade-in items-center justify-center rounded-full bg-fg px-1 text-[0.625rem] font-semibold tabular-nums text-bg"
                >
                  {displayCount > 99 ? "99" : displayCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>
      <MobileMenu />
    </>
  );
}

/** Account icon: /account when signed in, /login otherwise (browsing never requires it). */
function AccountLink() {
  const { t } = useTranslation();
  const signedIn = useAuthStore((s) => s.status === "signedIn");
  return (
    <Link
      href={signedIn ? "/account" : "/login"}
      aria-label={signedIn ? t("nav.account") : t("nav.login")}
      className="relative hidden h-11 w-11 items-center justify-center transition-opacity hover:opacity-70 sm:flex"
    >
      <UserRound className="h-5 w-5" strokeWidth={1.5} aria-hidden />
      {signedIn && <span aria-hidden className="absolute bottom-2.5 end-2.5 h-1.5 w-1.5 rounded-full bg-fg" />}
    </Link>
  );
}
