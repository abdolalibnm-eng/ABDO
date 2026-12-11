import { cn } from "@/lib/utils/cn";

interface SizePillProps {
  size: string;
  available: boolean;
  selected?: boolean;
  /** Static pills (product card) are smaller and not interactive. */
  variant?: "static" | "interactive";
  onSelect?: () => void;
  ariaLabel?: string;
}

export function SizePill({ size, available, selected, variant = "interactive", onSelect, ariaLabel }: SizePillProps) {
  if (variant === "static") {
    return (
      <span
        className={cn(
          "relative inline-flex h-6 min-w-6 items-center justify-center px-1 text-2xs tracking-wide",
          available ? "text-fg" : "text-muted/60 line-through decoration-muted/60",
        )}
        aria-label={ariaLabel}
      >
        {size}
      </span>
    );
  }

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-disabled={!available}
      aria-label={ariaLabel}
      disabled={!available}
      onClick={onSelect}
      className={cn(
        "relative flex h-12 min-w-12 items-center justify-center overflow-hidden rounded-sm border px-4 text-sm font-medium transition duration-150 ease-out active:scale-[0.97] motion-reduce:active:scale-100",
        selected ? "border-fg bg-fg text-bg" : "border-line-strong text-fg hover:border-fg",
        !available && "cursor-not-allowed border-line text-muted/50 hover:border-line",
      )}
    >
      {size}
      {!available && (
        <span aria-hidden className="pointer-events-none absolute inset-0">
          <span className="absolute left-1/2 top-1/2 h-px w-[140%] -translate-x-1/2 -translate-y-1/2 -rotate-[33deg] bg-line-strong" />
        </span>
      )}
    </button>
  );
}
