"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
}

/** Accessible tabs (WAI-ARIA pattern) with arrow-key navigation that respects RTL. */
interface TabsProps {
  items: TabItem[];
  className?: string;
  /** Controlled mode: the active tab id, with onChange. */
  value?: string;
  onChange?: (id: string) => void;
  /** Accessible name of the tab list. */
  label?: string;
  listClassName?: string;
  panelClassName?: string;
}

export function Tabs({ items, className, value, onChange, label, listClassName, panelClassName }: TabsProps) {
  const [internal, setInternal] = useState(items[0]?.id ?? "");
  const active = value ?? internal;
  const setActive = (id: string) => {
    if (value === undefined) setInternal(id);
    onChange?.(id);
  };
  const baseId = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = items.findIndex((i) => i.id === active);
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    let next = index;
    if (event.key === (rtl ? "ArrowLeft" : "ArrowRight")) next = (index + 1) % items.length;
    else if (event.key === (rtl ? "ArrowRight" : "ArrowLeft")) next = (index - 1 + items.length) % items.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = items.length - 1;
    else return;
    event.preventDefault();
    const item = items[next];
    if (!item) return;
    setActive(item.id);
    refs.current[next]?.focus();
  };

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className={cn("flex gap-6 border-b border-line", listClassName)}
      >
        {items.map((item, i) => {
          const selected = item.id === active;
          return (
            <button
              key={item.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              role="tab"
              type="button"
              id={`${baseId}-tab-${item.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(item.id)}
              className={cn(
                "-mb-px h-11 shrink-0 whitespace-nowrap border-b text-2xs uppercase tracking-label transition-colors duration-200",
                selected ? "border-fg text-fg" : "border-transparent text-muted hover:text-fg",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`${baseId}-panel-${item.id}`}
          aria-labelledby={`${baseId}-tab-${item.id}`}
          hidden={item.id !== active}
          tabIndex={0}
          className={panelClassName ?? "pt-5 text-sm leading-relaxed text-muted"}
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
