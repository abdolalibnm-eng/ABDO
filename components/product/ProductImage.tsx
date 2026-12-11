"use client";

import Image from "next/image";
import { isOptimizableImage } from "@/lib/utils/image";
import { cn } from "@/lib/utils/cn";

interface ProductImageProps {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}

/**
 * next/image in a parent with a set aspect ratio (fill mode).
 * Hosts outside next.config remotePatterns and uploaded data: URLs are served unoptimized.
 */
export function ProductImage({ src, alt, sizes, priority, className }: ProductImageProps) {
  if (!src) return <div className={cn("absolute inset-0 bg-elevated", className)} aria-hidden />;
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={!isOptimizableImage(src)}
      className={cn("object-cover", className)}
    />
  );
}
