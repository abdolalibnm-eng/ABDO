"use client";

import Link from "next/link";
import { ArrowUpRight, Banknote, MessageCircle, RefreshCw, Truck, UserRound } from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useStoreSettingsStore } from "@/lib/store/storeSettingsStore";
import { buildContactLink } from "@/lib/utils/whatsapp";
import { STORE_CONFIG } from "@/lib/config";
import { NAV_CATEGORIES, categoryHref } from "./navLinks";
import { Wordmark } from "./Wordmark";

export function Footer() {
  const { t } = useTranslation();
  const whatsappNumber = useStoreSettingsStore((s) => s.settings.whatsappNumber);
  return (
    <footer className="border-t border-line bg-bg">
      <div className="mx-auto grid max-w-site gap-12 px-6 py-16 sm:grid-cols-2 lg:grid-cols-4 lg:px-10">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Wordmark />
          <p className="max-w-sm text-sm leading-relaxed text-muted">{t("footer.about")}</p>
        </div>
        <div>
          <h2 className="mb-4 text-2xs uppercase tracking-label text-muted">{t("footer.shop")}</h2>
          <ul className="flex flex-col gap-1">
            <li>
              <Link href="/shop" className="link-underline inline-flex h-9 items-center text-sm text-fg">
                {t("shop.allProducts")}
              </Link>
            </li>
            {NAV_CATEGORIES.map((c) => (
              <li key={c}>
                <Link href={categoryHref(c)} className="link-underline inline-flex h-9 items-center text-sm text-fg">
                  {t(`categories.${c}`)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-4 text-2xs uppercase tracking-label text-muted">{t("footer.help")}</h2>
          <ul className="flex flex-col gap-3 text-sm text-fg">
            <li className="flex items-center gap-3">
              <Truck className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.5} aria-hidden />
              {t("footer.delivery")}
            </li>
            <li className="flex items-center gap-3">
              <Banknote className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.5} aria-hidden />
              {t("footer.payment")}
            </li>
            <li className="flex items-center gap-3">
              <RefreshCw className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.5} aria-hidden />
              {t("footer.exchange")}
            </li>
            <li>
              <a
                href={buildContactLink(whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-h-11 items-center gap-3"
              >
                <MessageCircle className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.5} aria-hidden />
                <span className="link-underline">{t("footer.contact")}</span>
                <ArrowUpRight className="rtl-flip h-3.5 w-3.5 text-muted" strokeWidth={1.5} aria-hidden />
              </a>
            </li>
            <li>
              <Link href="/account" className="flex min-h-11 items-center gap-3">
                <UserRound className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.5} aria-hidden />
                <span className="link-underline">{t("footer.account")}</span>
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-site flex-col gap-2 px-6 py-6 text-2xs uppercase tracking-label text-muted sm:flex-row sm:justify-between lg:px-10">
          <p>
            &copy; {new Date().getFullYear()} {STORE_CONFIG.name}. {t("footer.rights")}
          </p>
          <p>{t("footer.madeIn")}</p>
        </div>
      </div>
    </footer>
  );
}
