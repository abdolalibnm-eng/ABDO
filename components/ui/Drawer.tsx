"use client";

import { useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useFocusTrap } from "@/lib/hooks/useFocusTrap";
import { usePresence } from "@/lib/hooks/usePresence";
import { useScrollLock } from "@/lib/hooks/useScrollLock";
import { cn } from "@/lib/utils/cn";

export type DrawerSide = "end" | "start" | "bottom";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  closeLabel: string;
  side?: DrawerSide;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  /** Extra content rendered in the header row, before the close button. */
  headerExtra?: ReactNode;
}

const panelBase = "fixed z-50 flex flex-col bg-surface shadow-none transition-transform duration-300 ease-out";

const sideClasses: Record<DrawerSide, { panel: string; hidden: string }> = {
  // Logical sides: "end" is the right edge in LTR and the left edge in RTL.
  end: {
    panel: "inset-y-0 end-0 w-full max-w-md border-s border-line",
    hidden: "ltr:translate-x-full rtl:-translate-x-full",
  },
  start: {
    panel: "inset-y-0 start-0 w-full max-w-sm border-e border-line",
    hidden: "ltr:-translate-x-full rtl:translate-x-full",
  },
  bottom: {
    panel: "inset-x-0 bottom-0 max-h-[88vh] rounded-t-md border-t border-line",
    hidden: "translate-y-full",
  },
};

export function Drawer({
  open,
  onClose,
  title,
  closeLabel,
  side = "end",
  children,
  footer,
  className,
  headerExtra,
}: DrawerProps) {
  const { mounted, visible } = usePresence(open);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useFocusTrap(panelRef, open && mounted, onClose);
  useScrollLock(open);

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <>
      <div
        aria-hidden
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-50 bg-scrim transition-opacity duration-300 ease-out",
          visible ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(panelBase, sideClasses[side].panel, !visible && sideClasses[side].hidden, className)}
      >
        <div className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-line ps-6 pe-3">
          <h2 id={titleId} className="text-xs font-medium uppercase tracking-label text-fg">
            {title}
          </h2>
          <div className="flex items-center gap-1">
            {headerExtra}
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="flex h-11 w-11 items-center justify-center text-muted transition-colors hover:text-fg"
            >
              <X className="h-5 w-5" strokeWidth={1.5} aria-hidden />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer && <div className="shrink-0 border-t border-line bg-surface">{footer}</div>}
      </div>
    </>,
    document.body,
  );
}
