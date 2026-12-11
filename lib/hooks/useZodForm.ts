"use client";

import { useCallback, useRef, useState } from "react";
import type { z } from "zod";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { toFieldErrors, type FieldErrors } from "@/lib/utils/validation";

/**
 * Minimal form state on top of a zod schema whose messages are translation keys.
 * Fields validate on blur, then live once touched; submit validates everything
 * and focuses the first invalid control (looked up by name).
 */
export function useZodForm<S extends z.ZodType, V extends Record<string, unknown>>(schema: S, initial: V) {
  type F = keyof V & string;
  const [values, setValues] = useState<V>(initial);
  const [errors, setErrors] = useState<FieldErrors<F>>({});
  const touched = useRef<Partial<Record<F, boolean>>>({});
  const formRef = useRef<HTMLFormElement>(null);

  const errorsFor = useCallback(
    (next: V): FieldErrors<F> => {
      const result = schema.safeParse(next);
      return result.success ? {} : toFieldErrors<F>(result.error);
    },
    [schema],
  );

  const setField = <K extends F>(field: K, value: V[K]) => {
    setValues((prev) => {
      const next = { ...prev, [field]: value };
      if (touched.current[field]) {
        const fieldErrors = errorsFor(next);
        setErrors((e) => ({ ...e, [field]: fieldErrors[field] }));
      }
      return next;
    });
  };

  const onBlur = (field: F) => {
    touched.current[field] = true;
    const fieldErrors = errorsFor(values);
    setErrors((e) => ({ ...e, [field]: fieldErrors[field] }));
  };

  /**
   * Returns parsed data, or null after showing every error.
   * `using` validates with a narrower schema (e.g. contact fields only).
   */
  const validate = <T extends z.ZodType = S>(using?: T): z.output<T> | null => {
    const target = values;
    const result = (using ?? schema).safeParse(target);
    if (result.success) {
      setErrors({});
      return result.data as z.output<T>;
    }
    const fieldErrors = toFieldErrors<F>(result.error);
    setErrors(fieldErrors);
    for (const key of Object.keys(target)) touched.current[key as F] = true;
    const first = Object.keys(fieldErrors)[0];
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    return null;
  };

  const errorKey = (field: F): TranslationKey | undefined => errors[field];

  return { values, setValues, setField, onBlur, errors, setErrors, errorKey, validate, formRef };
}
