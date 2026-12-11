"use client";

import { create } from "zustand";
import type { Profile } from "@/types";

export interface AuthUser {
  id: string;
  email: string;
  emailConfirmed: boolean;
}

interface AuthState {
  /** "loading" until Supabase reports the initial session. */
  status: "loading" | "guest" | "signedIn";
  user: AuthUser | null;
  profile: Profile | null;
  /** "ready" once the profile request finished (profile may still be null if it failed). */
  profileStatus: "idle" | "loading" | "ready";
  setUser: (user: AuthUser | null) => void;
  setProfile: (profile: Profile | null) => void;
}

/**
 * Current auth session (kept in sync by components/providers/AuthSync).
 * The session itself is stored by Supabase in cookies; nothing here is persisted.
 */
export const useAuthStore = create<AuthState>()((set) => ({
  status: "loading",
  user: null,
  profile: null,
  profileStatus: "idle",
  setUser: (user) =>
    set(user ? { user, status: "signedIn" } : { user: null, profile: null, profileStatus: "idle", status: "guest" }),
  setProfile: (profile) => set({ profile, profileStatus: "ready" }),
}));

/** Role comes from profiles.role; the database enforces it with RLS, this only drives the UI. */
export const selectIsAdmin = (s: AuthState) => s.profile?.role === "admin";
