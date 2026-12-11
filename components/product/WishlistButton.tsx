"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Heart } from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useWishlistStore } from "@/lib/store/wishlistStore";
import { toast } from "@/lib/store/toastStore";
import { cn } from "@/lib/utils/cn";

interface WishlistButtonProps {
  productId: string;
  name: string;
  className?: string;
  /** "overlay" sits on product photos; "inline" sits next to the add-to-cart button. */
  variant?: "overlay" | "inline";
}

/** Heart toggle saved to the account. Guests are offered to log in (nothing is blocked). */
export function WishlistButton({ productId, name, className, variant = "overlay" }: WishlistButtonProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const saved = useWishlistStore((s) => s.productIds.includes(productId));
  const toggle = useWishlistStore((s) => s.toggle);
  const [busy, setBusy] = useState(false);

  const onClick = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await toggle(productId);
      if (result === "login") {
        toast(t("account.wishlist.loginRequired"), {
          action: {
            label: t("account.wishlist.loginAction"),
            onClick: () => router.push(`/login?next=${encodeURIComponent(pathname)}`),
          },
        });
      } else {
        toast(t(result === "added" ? "account.wishlist.added" : "account.wishlist.removed"), { variant: "success" });
      }
    } catch {
      toast(t("auth.errors.generic"), { variant: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void onClick()}
      aria-pressed={saved}
      aria-label={t(saved ? "account.wishlist.remove" : "account.wishlist.add", { name })}
      className={cn(
        "flex h-11 w-11 items-center justify-center transition-colors duration-150 ease-out",
        variant === "overlay" ? "text-fg/80 hover:text-fg" : "border border-line text-muted hover:border-fg hover:text-fg",
        className,
      )}
    >
      <Heart className={cn("h-4 w-4", saved && "fill-current text-fg")} strokeWidth={1.5} aria-hidden />
    </button>
  );
}
