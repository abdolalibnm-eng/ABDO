"use client";

import { useEffect } from "react";
import { repositories } from "@/lib/repositories";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { useAdminStore } from "@/lib/store/adminStore";
import { useCartStore } from "@/lib/store/cartStore";
import { useDiscountStore } from "@/lib/store/discountStore";
import { useHydrationStore } from "@/lib/store/hydrationStore";
import { useOrderStore } from "@/lib/store/orderStore";
import { useProductStore } from "@/lib/store/productStore";
import { useSettingsStore } from "@/lib/store/settingsStore";
import { LOCALE_COOKIE } from "@/lib/config";

/**
 * Runs once after mount:
 *  - rehydrates persisted Zustand stores (skipHydration avoids SSR mismatches),
 *  - loads catalog / orders / discounts through the repository layer,
 *  - keeps every open tab in sync.
 */
export function StoreBootstrap() {
  const { locale, setLocale } = useLocale();

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      useCartStore.persist.rehydrate(),
      useSettingsStore.persist.rehydrate(),
      useAdminStore.persist.rehydrate(),
    ]).then(() => {
      if (cancelled) return;
      useHydrationStore.getState().setHydrated();
      // Cookie cleared but a saved preference exists: restore it.
      const saved = useSettingsStore.getState().locale;
      const hasCookie = document.cookie.split("; ").some((c) => c.startsWith(`${LOCALE_COOKIE}=`));
      if (!hasCookie && saved !== locale && localStorage.getItem("zaza:settings")) setLocale(saved);
      else useSettingsStore.setState({ locale });
    });

    void useProductStore.getState().load();
    void useOrderStore.getState().load();
    void useDiscountStore.getState().load();

    const unsubscribe = repositories.subscribe(() => {
      void useProductStore.getState().load(true);
      void useOrderStore.getState().load(true);
      void useDiscountStore.getState().load(true);
    });

    const onStorage = (event: StorageEvent) => {
      if (event.key === "zaza:cart") void useCartStore.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);

    return () => {
      cancelled = true;
      unsubscribe();
      window.removeEventListener("storage", onStorage);
    };
    // Bootstrap must run exactly once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
