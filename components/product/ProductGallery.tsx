"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { cn } from "@/lib/utils/cn";
import { ProductImage } from "./ProductImage";

interface ProductGalleryProps {
  images: string[];
  name: string;
}

/**
 * Native scroll-snap carousel: swipe on touch devices, thumbnails and
 * arrow buttons on desktop. The active slide is tracked with an
 * IntersectionObserver, which works identically in LTR and RTL.
 */
export function ProductGallery({ images, name }: ProductGalleryProps) {
  const { t } = useTranslation();
  const trackRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const index = Number((entry.target as HTMLElement).dataset.index);
            if (!Number.isNaN(index)) setActive(index);
          }
        }
      },
      { root: track, threshold: 0.6 },
    );
    slideRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [images]);

  const goTo = (index: number) => {
    const clamped = (index + images.length) % images.length;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    slideRefs.current[clamped]?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "nearest",
      inline: "start",
    });
    setActive(clamped);
  };

  return (
    <div className="flex flex-col gap-3 md:flex-row-reverse md:gap-4">
      <div className="relative flex-1">
        <div
          ref={trackRef}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto bg-surface"
          aria-roledescription="carousel"
          aria-label={name}
        >
          {images.map((src, i) => (
            <div
              key={`${src.slice(0, 64)}-${i}`}
              ref={(el) => {
                slideRefs.current[i] = el;
              }}
              data-index={i}
              role="group"
              aria-roledescription="slide"
              aria-label={t("product.galleryImage", { name, index: i + 1, total: images.length })}
              className="relative aspect-product w-full shrink-0 snap-start"
            >
              <ProductImage
                src={src}
                alt={t("product.galleryImage", { name, index: i + 1, total: images.length })}
                sizes="(min-width: 1024px) 50vw, 100vw"
                priority={i === 0}
              />
            </div>
          ))}
        </div>

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => goTo(active - 1)}
              aria-label={t("product.previousImage")}
              className="absolute start-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center border border-line bg-bg/80 text-fg transition-colors hover:bg-bg md:flex"
            >
              <ChevronLeft className="rtl-flip h-5 w-5" strokeWidth={1.5} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => goTo(active + 1)}
              aria-label={t("product.nextImage")}
              className="absolute end-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center border border-line bg-bg/80 text-fg transition-colors hover:bg-bg md:flex"
            >
              <ChevronRight className="rtl-flip h-5 w-5" strokeWidth={1.5} aria-hidden />
            </button>
            {/* Mobile position indicator */}
            <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5 md:hidden" aria-hidden>
              {images.map((_, i) => (
                <span
                  key={i}
                  className={cn("h-px w-6 transition-colors duration-200", i === active ? "bg-fg" : "bg-fg/30")}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto md:w-20 md:flex-col md:overflow-visible">
          {images.map((src, i) => (
            <button
              key={`thumb-${i}`}
              type="button"
              onClick={() => goTo(i)}
              aria-label={t("product.showImage", { index: i + 1 })}
              aria-current={i === active}
              className={cn(
                "relative aspect-product w-16 shrink-0 overflow-hidden border bg-surface transition-opacity duration-200 md:w-full",
                i === active ? "border-fg opacity-100" : "border-transparent opacity-50 hover:opacity-100",
              )}
            >
              <ProductImage src={src} alt="" sizes="80px" priority={i === 0} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
