"use client";

import type { ReactNode } from "react";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";
import { Toaster } from "@/components/ui/Toast";
import type { Locale } from "@/types";
import { StoreBootstrap } from "./StoreBootstrap";

export function Providers({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <LocaleProvider initialLocale={locale}>
      <StoreBootstrap />
      {children}
      <Toaster />
    </LocaleProvider>
  );
}
