import Link from "next/link";
import { cn } from "@/lib/utils/cn";
import { STORE_CONFIG } from "@/lib/config";

/** Custom-set text wordmark. Always Latin and LTR, like a logo. */
export function Wordmark({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      dir="ltr"
      aria-label={STORE_CONFIG.name}
      className={cn("inline-flex items-baseline font-sans text-sm font-semibold uppercase leading-none", className)}
    >
      <span className="tracking-wordmark">ZAZA</span>
      <span aria-hidden className="mx-2 inline-block h-[0.55em] w-px translate-y-[0.05em] bg-current opacity-50" />
      <span className="font-light tracking-wordmark">SHOP</span>
    </Link>
  );
}
