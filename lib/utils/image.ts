const MAX_DIMENSION = 1200;
const QUALITY = 0.8;

/**
 * Reads an image file, scales it so the longest side is at most 1200px and
 * re-encodes it as WebP (typically 60-180 KB for a product photo) before it is
 * uploaded to Supabase Storage.
 */
export async function compressImageToWebP(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("not-an-image");

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(bitmapUrl);
    const scale = Math.min(1, MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.round(image.naturalWidth * scale);
    const height = Math.round(image.naturalHeight * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas-unavailable");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, width, height);

    const webp = await toBlob(canvas, "image/webp");
    // Old Safari silently falls back to PNG; use JPEG then, which is far smaller.
    return webp.type === "image/webp" ? webp : toBlob(canvas, "image/jpeg");
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("encode-failed"))), type, QUALITY);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image-load-failed"));
    img.src = src;
  });
}

const SUPABASE_HOST = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").host;
  } catch {
    return "";
  }
})();

/** True for hosts configured in next.config.ts images.remotePatterns. */
export function isOptimizableImage(src: string): boolean {
  try {
    const { host, hostname, protocol, pathname } = new URL(src);
    if (SUPABASE_HOST && host === SUPABASE_HOST) return pathname.startsWith("/storage/v1/object/public/");
    return protocol === "https:" && ["images.unsplash.com", "images.pexels.com"].includes(hostname);
  } catch {
    return false;
  }
}
