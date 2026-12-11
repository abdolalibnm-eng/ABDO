"use client";

import Image from "next/image";
import { ArrowDown } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { useTranslation } from "@/lib/i18n/useTranslation";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1619603364904-c0498317e145?auto=format&fit=crop&w=2000&q=80";

export function Hero() {
  const { t } = useTranslation();

  const scrollToCatalog = () => {
    const target = document.getElementById("catalog");
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    target.focus({ preventScroll: true });
  };

  return (
    <section aria-labelledby="hero-title" className="relative flex h-[100svh] min-h-[36rem] items-end overflow-hidden bg-surface">
      <Image
        src={HERO_IMAGE}
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-[50%_30%] opacity-70"
      />
      {/* Flat scrim for legibility (no gradient). */}
      <div aria-hidden className="absolute inset-0 bg-bg/40" />

      <div className="relative mx-auto w-full max-w-site px-6 pb-14 sm:pb-20 lg:px-10">
        <p className="mb-6 animate-fade-in text-2xs uppercase tracking-label text-accent">{t("home.eyebrow")}</p>
        <h1 id="hero-title" className="text-display font-semibold uppercase text-fg">
          <span className="block animate-slide-up">{t("home.headlineLine1")}</span>
          <span className="block animate-slide-up [animation-delay:80ms]">{t("home.headlineLine2")}</span>
        </h1>
        <div className="mt-8 flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <p className="max-w-md text-sm leading-relaxed text-fg/80 sm:text-base">{t("home.subline")}</p>
          <button type="button" onClick={scrollToCatalog} className={buttonClasses("primary", "lg", "self-start")}>
            {t("home.cta")}
            <ArrowDown className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          </button>
        </div>
      </div>
    </section>
  );
}
