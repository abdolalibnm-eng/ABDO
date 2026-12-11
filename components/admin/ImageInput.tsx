"use client";

import { useId, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, GripVertical, ImagePlus, Link2, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { repositories, RepositoryError } from "@/lib/repositories";
import { compressImageToWebP, isOptimizableImage } from "@/lib/utils/image";
import { imageUrlSchema } from "@/lib/utils/validation";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils/cn";

interface ImageInputProps {
  images: string[];
  onChange: (images: string[]) => void;
  error?: string;
}

/**
 * Add product images by URL or upload (compressed to WebP), drag to reorder
 * (arrow buttons do the same on touch screens and keyboards), and remove.
 * The first image is the cover.
 */
export function ImageInput({ images, onChange, error }: ImageInputProps) {
  const { t } = useTranslation();
  const urlId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);

  const addUrl = () => {
    const parsed = imageUrlSchema.safeParse(url);
    if (!parsed.success) {
      setUrlError(t((parsed.error.issues[0]?.message ?? "validation.urlInvalid") as TranslationKey));
      return;
    }
    onChange([...images, parsed.data]);
    setUrl("");
    setUrlError(null);
  };

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setUploadError(null);
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        const blob = await compressImageToWebP(file);
        uploaded.push(await repositories.products.uploadImage(blob));
      }
      onChange([...images, ...uploaded]);
    } catch (error) {
      setUploadError(
        error instanceof RepositoryError ? t("admin.form.uploadFailedServer") : t("admin.form.uploadFailed"),
      );
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    const [item] = next.splice(from, 1);
    if (item === undefined) return;
    next.splice(to, 0, item);
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-4">
      {images.length > 0 && (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {images.map((src, i) => (
            <li
              key={`${src.slice(-48)}-${i}`}
              draggable
              onDragStart={(e) => {
                setDragFrom(i);
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", String(i));
              }}
              onDragOver={(e) => {
                if (dragFrom === null) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (dragOver !== i) setDragOver(i);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragFrom !== null && dragFrom !== i) move(dragFrom, i);
                setDragFrom(null);
                setDragOver(null);
              }}
              onDragEnd={() => {
                setDragFrom(null);
                setDragOver(null);
              }}
              data-testid="image-tile"
              className={cn(
                "flex cursor-grab flex-col gap-1.5 transition-opacity active:cursor-grabbing",
                dragFrom === i && "opacity-40",
              )}
            >
              <div
                className={cn(
                  "relative aspect-product overflow-hidden border bg-elevated",
                  dragOver === i && dragFrom !== i ? "border-accent ring-1 ring-accent" : i === 0 ? "border-fg" : "border-line",
                )}
              >
                <span className="absolute end-1.5 top-1.5 z-10 bg-bg/80 p-0.5 text-muted" aria-hidden>
                  <GripVertical className="h-3.5 w-3.5" strokeWidth={1.5} />
                </span>
                <Image
                  src={src}
                  alt={t("admin.form.imageAlt", { index: i + 1 })}
                  fill
                  sizes="160px"
                  unoptimized={!isOptimizableImage(src)}
                  className="pointer-events-none object-cover"
                  draggable={false}
                />
                {i === 0 && (
                  <span className="absolute start-1.5 top-1.5 bg-fg px-1.5 py-0.5 text-[0.625rem] uppercase tracking-label text-bg">
                    {t("admin.form.cover")}
                  </span>
                )}
              </div>
              <div className="flex justify-between">
                <button
                  type="button"
                  onClick={() => move(i, i - 1)}
                  disabled={i === 0}
                  aria-label={t("admin.form.moveUp", { index: i + 1 })}
                  className="flex h-9 w-9 items-center justify-center text-muted hover:text-fg disabled:opacity-30"
                >
                  <ChevronLeft className="rtl-flip h-4 w-4" strokeWidth={1.5} aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => onChange(images.filter((_, idx) => idx !== i))}
                  aria-label={t("admin.form.removeImage", { index: i + 1 })}
                  className="flex h-9 w-9 items-center justify-center text-muted hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => move(i, i + 1)}
                  disabled={i === images.length - 1}
                  aria-label={t("admin.form.moveDown", { index: i + 1 })}
                  className="flex h-9 w-9 items-center justify-center text-muted hover:text-fg disabled:opacity-30"
                >
                  <ChevronRight className="rtl-flip h-4 w-4" strokeWidth={1.5} aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor={urlId} className="text-2xs uppercase tracking-label text-muted">
          {t("admin.form.imageUrl")}
        </label>
        <div className="flex gap-2">
          <Input
            id={urlId}
            type="url"
            dir="ltr"
            value={url}
            placeholder={t("admin.form.imageUrlPlaceholder")}
            onChange={(e) => {
              setUrl(e.target.value);
              setUrlError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addUrl();
              }
            }}
            invalid={!!urlError}
            className="h-11"
          />
          <Button variant="secondary" onClick={addUrl} className="shrink-0">
            <Link2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            {t("admin.form.addUrl")}
          </Button>
        </div>
        {urlError && (
          <p role="alert" className="text-xs text-danger">
            {urlError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          id={`${urlId}-file`}
          onChange={(e) => void onFiles(e.target.files)}
        />
        <label
          htmlFor={`${urlId}-file`}
          className={cn(
            "flex min-h-20 cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-line-strong px-4 py-5 text-center text-xs text-muted transition-colors hover:border-fg hover:text-fg",
            uploading && "pointer-events-none opacity-60",
          )}
        >
          {uploading ? (
            <Upload className="h-5 w-5 animate-shimmer" strokeWidth={1.5} aria-hidden />
          ) : (
            <ImagePlus className="h-5 w-5" strokeWidth={1.5} aria-hidden />
          )}
          <span className="uppercase tracking-label text-fg">
            {uploading ? t("admin.form.uploading") : t("admin.form.upload")}
          </span>
          <span>{t("admin.form.uploadHint")}</span>
        </label>
        {uploadError && (
          <p role="alert" className="text-xs text-danger">
            {uploadError}
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
