"use client";

import { useEffect } from "react";
import type { User } from "@supabase/supabase-js";
import { repositories } from "@/lib/repositories";
import { getSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { useAddressStore } from "@/lib/store/addressStore";
import { useAuthStore, type AuthUser } from "@/lib/store/authStore";
import { mergeCartItems, useCartStore } from "@/lib/store/cartStore";
import { useCustomerStore } from "@/lib/store/customerStore";
import { useDiscountStore } from "@/lib/store/discountStore";
import { useOrderStore } from "@/lib/store/orderStore";
import { useProductStore } from "@/lib/store/productStore";
import { useWishlistStore } from "@/lib/store/wishlistStore";

const toAuthUser = (user: User): AuthUser => ({
  id: user.id,
  email: user.email ?? "",
  emailConfirmed: Boolean(user.email_confirmed_at),
});

/** Data that depends on who is signed in is dropped whenever the user changes. */
function resetUserData() {
  useOrderStore.getState().reset();
  useAddressStore.getState().reset();
  useWishlistStore.getState().reset();
  useDiscountStore.getState().reset();
  useCustomerStore.getState().reset();
}

/**
 * Keeps the auth store in sync with Supabase Auth and, on sign-in:
 *  - loads the profile,
 *  - merges the guest cart (LocalStorage) into the account cart (cart_items),
 *  - links earlier guest orders placed with the same verified email,
 *  - reloads the catalog (admins also see hidden products).
 * While signed in, cart changes are written to cart_items. On sign-out the
 * cart is emptied so the next person on this device starts clean.
 */
export function AuthSync() {
  useEffect(() => {
    if (!isSupabaseConfigured) {
      useAuthStore.getState().setUser(null);
      return;
    }
    const supabase = getSupabase();
    let syncingCart = false;
    // Cart writes run one at a time; changes made meanwhile collapse into the next write.
    let cartQueue: Promise<void> = Promise.resolve();
    let cartDirty = false;

    const onSignedIn = async (user: AuthUser) => {
      const auth = useAuthStore.getState();
      const switched = auth.user?.id !== user.id;
      auth.setUser(user);
      if (!switched) return;
      resetUserData();
      useAuthStore.setState({ profile: null, profileStatus: "loading" });

      syncingCart = true;
      try {
        await useCartStore.persist.rehydrate();
        const [profile, serverCart] = await Promise.all([
          repositories.customers.getProfile(user.id),
          repositories.customers.getCart(user.id),
        ]);
        useAuthStore.getState().setProfile(profile);
        const merged = mergeCartItems(serverCart, useCartStore.getState().items);
        useCartStore.getState().replaceItems(merged);
        if (merged.length !== serverCart.length || merged.some((m, i) => m.quantity !== serverCart[i]?.quantity)) {
          await repositories.customers.replaceCart(user.id, merged);
        }
      } catch {
        /* Profile or cart could not load: the store keeps working with the local cart. */
        if (useAuthStore.getState().profileStatus !== "ready") useAuthStore.getState().setProfile(null);
      } finally {
        syncingCart = false;
      }

      if (user.emailConfirmed) {
        repositories.orders.claimGuestOrders().catch(() => undefined);
      }
      void useWishlistStore.getState().load();
      void useProductStore.getState().load(true);
    };

    const onSignedOut = () => {
      const wasSignedIn = useAuthStore.getState().user !== null;
      useAuthStore.getState().setUser(null);
      if (!wasSignedIn) return;
      resetUserData();
      useCartStore.getState().clear();
      void useProductStore.getState().load(true);
    };

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      // Supabase advises against awaiting other Supabase calls inside this callback.
      window.setTimeout(() => {
        if (!session?.user) return onSignedOut();
        const user = toAuthUser(session.user);
        if (event === "USER_UPDATED") {
          useAuthStore.getState().setUser(user);
          void repositories.customers.getProfile(user.id).then((p) => useAuthStore.getState().setProfile(p));
          return;
        }
        void onSignedIn(user);
      }, 0);
    });

    // Push local cart edits to the account cart while signed in (immediately, so a
    // reload right after adding an item never loses it).
    const unsubscribeCart = useCartStore.subscribe((state, prev) => {
      const user = useAuthStore.getState().user;
      if (!user || syncingCart || state.items === prev.items) return;
      cartDirty = true;
      cartQueue = cartQueue
        .then(async () => {
          if (!cartDirty || useAuthStore.getState().user?.id !== user.id) return;
          cartDirty = false;
          await repositories.customers.replaceCart(user.id, useCartStore.getState().items);
        })
        .catch(() => undefined);
    });

    return () => {
      data.subscription.unsubscribe();
      unsubscribeCart();
    };
  }, []);

  return null;
}
