"use client";

import { useEffect } from "react";
import { LOCALE_COOKIE } from "@/lib/config";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { useAuthStore } from "@/lib/store/authStore";
import { useCartStore } from "@/lib/store/cartStore";
import { useDiscountStore } from "@/lib/store/discountStore";
import { useHydrationStore } from "@/lib/store/hydrationStore";
import { useProductStore } from "@/lib/store/productStore";
import { useSettingsStore } from "@/lib/store/settingsStore";
import { useStoreSettingsStore } from "@/lib/store/storeSettingsStore";
import { toSettings, type SettingsRow } from "@/lib/repositories/supabase/mappers";
import { getSupabase } from "@/lib/supabase/client";
import { AuthSync } from "./AuthSync";

/**
 * Runs once after mount:
 *  - rehydrates the persisted guest cart and language preference
 *    (skipHydration avoids SSR mismatches),
 *  - loads the catalog and store settings from Supabase and re-checks a saved discount code,
 *  - listens to store_settings over Realtime: settings changes apply at once, and a new
 *    catalog_version (any admin product change) reloads the catalog, so admin edits
 *    show up on open storefronts instantly,
 *  - refreshes stock when the tab regains focus, so carts see sell-outs early,
 *  - keeps the guest cart in sync across tabs.
 */
export function StoreBootstrap() {
  const { locale, setLocale } = useLocale();

  useEffect(() => {
    let cancelled = false;

    Promise.all([useCartStore.persist.rehydrate(), useSettingsStore.persist.rehydrate()]).then(() => {
      if (cancelled) return;
      useHydrationStore.getState().setHydrated();
      // Cookie cleared but a saved preference exists: restore it.
      const saved = useSettingsStore.getState().locale;
      const hasCookie = document.cookie.split("; ").some((c) => c.startsWith(`${LOCALE_COOKIE}=`));
      if (!hasCookie && saved !== locale && localStorage.getItem("zaza:settings")) setLocale(saved);
      else useSettingsStore.setState({ locale });

      const code = useCartStore.getState().discountCode;
      if (code && isSupabaseConfigured) void useDiscountStore.getState().lookup(code, true).catch(() => undefined);
    });

    let unsubscribe = () => {};
    if (isSupabaseConfigured) {
      void useProductStore.getState().load();
      void useStoreSettingsStore.getState().load();

      let reloadTimer: ReturnType<typeof setTimeout> | undefined;
      const channel = getSupabase()
        .channel("store-settings")
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "store_settings" }, (payload) => {
          const next = toSettings(payload.new as SettingsRow);
          const previous = useStoreSettingsStore.getState().settings.catalogVersion;
          useStoreSettingsStore.getState().apply(next);
          if (next.catalogVersion !== previous) {
            clearTimeout(reloadTimer);
            reloadTimer = setTimeout(() => void useProductStore.getState().load(true), 250);
          }
        })
        .subscribe();
      unsubscribe = () => {
        clearTimeout(reloadTimer);
        void getSupabase().removeChannel(channel);
      };
    } else {
      useProductStore.setState({ status: "error" });
    }

    let lastRefresh = Date.now();
    const onVisible = () => {
      if (document.visibilityState !== "visible" || Date.now() - lastRefresh < 30_000) return;
      lastRefresh = Date.now();
      void useProductStore.getState().load(true);
      void useStoreSettingsStore.getState().load(true);
    };
    document.addEventListener("visibilitychange", onVisible);

    const onStorage = (event: StorageEvent) => {
      // Only the guest cart lives in LocalStorage; a signed-in cart syncs through the database.
      if (event.key === "zaza:cart" && !useAuthStore.getState().user) void useCartStore.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);

    return () => {
      cancelled = true;
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("storage", onStorage);
    };
    // Bootstrap must run exactly once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <AuthSync />;
}
