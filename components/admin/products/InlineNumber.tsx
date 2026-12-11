"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils/cn";

interface InlineNumberProps {
  value: number;
  /** Shown when not editing (e.g. a formatted price). */
  display?: string;
  min: number;
  max?: number;
  label: string;
  /** Resolve to keep the new value; throw to revert (the caller shows the toast). */
  onSave: (value: number) => Promise<void>;
  className?: string;
}

/**
 * Click-to-edit number for the products table. Enter or blur saves,
 * Escape cancels. Invalid or unchanged input just closes the editor.
 */
export function InlineNumber({ value, display, min, max = 1_000_000, label, onSave, className }: InlineNumberProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const done = useRef(false);

  useEffect(() => {
    if (editing) {
      done.current = false;
      inputRef.current?.select();
    }
  }, [editing]);

  const commit = async () => {
    if (done.current) return;
    done.current = true;
    const next = Number(draft);
    if (draft.trim() === "" || !Number.isInteger(next) || next < min || next > max || next === value) {
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      await onSave(next);
    } catch {
      // Caller reported the error; the cell shows the stored value again.
    } finally {
      setSaving(false);
      setEditing(false);
    }
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        aria-label={label}
        value={draft}
        disabled={saving}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => void commit()}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            void commit();
          } else if (e.key === "Escape") {
            done.current = true;
            setEditing(false);
          }
        }}
        className={cn(
          "h-8 w-20 rounded-sm border border-fg bg-bg px-2 text-sm tabular-nums text-fg outline-none",
          saving && "opacity-60",
          className,
        )}
      />
    );
  }

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        setDraft(String(value));
        setEditing(true);
      }}
      className={cn(
        "h-8 min-w-8 rounded-sm border border-transparent px-2 text-sm tabular-nums transition-colors hover:border-line-strong hover:bg-elevated",
        className,
      )}
    >
      {display ?? value}
    </button>
  );
}
