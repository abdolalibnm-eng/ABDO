"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { STORE_CONFIG } from "@/lib/config";
import { sha256Hex } from "@/lib/utils/sha256";

/*
 * IMPORTANT: this PIN gate runs entirely in the browser. It is NOT real
 * security: the hash ships in the JS bundle and the session flag lives in
 * LocalStorage, so anyone with DevTools can bypass it. It only exists so the
 * dashboard is not one click away for casual visitors. Replace it with
 * Supabase Auth (email/magic link + RLS policies) before going public.
 */

type UnlockResult =
  | { ok: true }
  | { ok: false; reason: "wrong"; attemptsLeft: number }
  | { ok: false; reason: "locked"; retryInMs: number };

interface AdminState {
  sessionExpiresAt: number | null;
  failedAttempts: number;
  lockedUntil: number | null;
  unlock: (pin: string) => Promise<UnlockResult>;
  logout: () => void;
  isSessionValid: () => boolean;
}

export const useAdminStore = create<AdminState>()(
  persist(
    (set, get) => ({
      sessionExpiresAt: null,
      failedAttempts: 0,
      lockedUntil: null,

      unlock: async (pin) => {
        const now = Date.now();
        const { lockedUntil } = get();
        if (lockedUntil && lockedUntil > now) {
          return { ok: false, reason: "locked", retryInMs: lockedUntil - now };
        }
        const hash = await sha256Hex(pin.trim());
        if (hash === STORE_CONFIG.adminPinHash) {
          set({
            sessionExpiresAt: now + STORE_CONFIG.adminSessionMs,
            failedAttempts: 0,
            lockedUntil: null,
          });
          return { ok: true };
        }
        const failedAttempts = get().failedAttempts + 1;
        if (failedAttempts >= STORE_CONFIG.adminMaxAttempts) {
          set({ failedAttempts: 0, lockedUntil: now + STORE_CONFIG.adminLockoutMs });
          return { ok: false, reason: "locked", retryInMs: STORE_CONFIG.adminLockoutMs };
        }
        set({ failedAttempts, lockedUntil: null });
        return {
          ok: false,
          reason: "wrong",
          attemptsLeft: STORE_CONFIG.adminMaxAttempts - failedAttempts,
        };
      },

      logout: () => set({ sessionExpiresAt: null }),

      isSessionValid: () => {
        const exp = get().sessionExpiresAt;
        return exp !== null && exp > Date.now();
      },
    }),
    {
      name: "zaza:admin-session",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    },
  ),
);
