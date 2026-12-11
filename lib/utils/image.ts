const MAX_DIMENSION = 1200;
const QUALITY = 0.8;

/**
 * Reads an image file, scales it so the longest side is at most 1200px and
 * re-encodes it as WebP. Returns a data URL small enough for LocalStorage
 * (typically 60-180 KB for a product photo).
 */
export async function compressImageToWebP(file: File): Promise<string> {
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

    const dataUrl = canvas.toDataURL("image/webp", QUALITY);
    // Safari < 14 silently falls back to PNG; use JPEG then, which is far smaller.
    if (!dataUrl.startsWith("data:image/webp")) return canvas.toDataURL("image/jpeg", QUALITY);
    return dataUrl;
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image-load-failed"));
    img.src = src;
  });
}

/** True for hosts configured in next.config.ts images.remotePatterns. */
export function isOptimizableImage(src: string): boolean {
  try {
    const { hostname, protocol } = new URL(src);
    return protocol === "https:" && ["images.unsplash.com", "images.pexels.com"].includes(hostname);
  } catch {
    return false;
  }
}
