"use client";

import type { AuthError } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase/client";
import { normalizeMoroccanPhone } from "@/lib/utils/phone";
import type { TranslationKey } from "@/lib/i18n/dictionaries";

/**
 * Thin wrappers around Supabase Auth. Every function returns a translation key
 * on failure so forms can show the message in the active language.
 */
export type AuthResult<T = void> = { ok: true; data: T } | { ok: false; error: TranslationKey };

function callbackUrl(next: string): string {
  const url = new URL("/auth/callback", window.location.origin);
  url.searchParams.set("next", safeNext(next));
  return url.toString();
}

/** Only same-site relative paths are allowed as post-login destinations. */
export function safeNext(next: string | null | undefined, fallback = "/account"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}

function mapError(error: AuthError | Error | null | undefined): TranslationKey {
  const message = error?.message?.toLowerCase() ?? "";
  const code = (error as AuthError | undefined)?.code ?? "";
  if (code === "invalid_credentials" || message.includes("invalid login credentials")) return "auth.errors.invalidCredentials";
  if (code === "email_not_confirmed" || message.includes("email not confirmed")) return "auth.errors.emailNotConfirmed";
  if (code === "user_already_exists" || message.includes("already registered")) return "auth.errors.emailTaken";
  if (code === "weak_password" || message.includes("password should")) return "auth.errors.weakPassword";
  if (code === "same_password") return "auth.errors.samePassword";
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || message.includes("rate limit"))
    return "auth.errors.rateLimited";
  if (message.includes("fetch") || message.includes("network")) return "auth.errors.network";
  return "auth.errors.generic";
}

export interface SignUpInput {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  /** Where to land after clicking the verification link. */
  next?: string;
}

/** Creates an account. With email confirmation on, the user must verify before signing in. */
export async function signUp(input: SignUpInput): Promise<AuthResult<{ needsVerification: boolean }>> {
  const { data, error } = await getSupabase().auth.signUp({
    email: input.email.trim().toLowerCase(),
    password: input.password,
    options: {
      emailRedirectTo: callbackUrl(input.next ?? "/account"),
      data: { full_name: input.fullName.trim(), phone: normalizeMoroccanPhone(input.phone) },
    },
  });
  if (error) return { ok: false, error: mapError(error) };
  // Supabase hides whether an email exists: a repeat sign-up returns a user without identities.
  if (data.user && data.user.identities?.length === 0) return { ok: false, error: "auth.errors.emailTaken" };
  return { ok: true, data: { needsVerification: !data.session } };
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  const { error } = await getSupabase().auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  return error ? { ok: false, error: mapError(error) } : { ok: true, data: undefined };
}

export async function signInWithGoogle(next: string): Promise<AuthResult> {
  const { error } = await getSupabase().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callbackUrl(next) },
  });
  return error ? { ok: false, error: mapError(error) } : { ok: true, data: undefined };
}

export async function resendVerification(email: string): Promise<AuthResult> {
  const { error } = await getSupabase().auth.resend({
    type: "signup",
    email: email.trim().toLowerCase(),
    options: { emailRedirectTo: callbackUrl("/account") },
  });
  return error ? { ok: false, error: mapError(error) } : { ok: true, data: undefined };
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  const { error } = await getSupabase().auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: callbackUrl("/auth/reset-password"),
  });
  return error ? { ok: false, error: mapError(error) } : { ok: true, data: undefined };
}

export async function updatePassword(password: string): Promise<AuthResult> {
  const { error } = await getSupabase().auth.updateUser({ password });
  return error ? { ok: false, error: mapError(error) } : { ok: true, data: undefined };
}

/** Re-checks the current password before setting a new one (owner settings page). */
export async function changePassword(current: string, next: string): Promise<AuthResult> {
  const { data } = await getSupabase().auth.getUser();
  const email = data.user?.email;
  if (!email) return { ok: false, error: "auth.errors.generic" };
  const check = await getSupabase().auth.signInWithPassword({ email, password: current });
  if (check.error) return { ok: false, error: "auth.errors.wrongCurrentPassword" };
  return updatePassword(next);
}

/** Sends a confirmation link to the new address; the change applies once it is clicked. */
export async function updateEmail(email: string): Promise<AuthResult> {
  const { error } = await getSupabase().auth.updateUser(
    { email: email.trim().toLowerCase() },
    { emailRedirectTo: callbackUrl("/account") },
  );
  return error ? { ok: false, error: mapError(error) } : { ok: true, data: undefined };
}

export async function signOut(): Promise<void> {
  await getSupabase().auth.signOut();
}

/** 0-4 strength score for the password meter (length + character variety). */
export function passwordStrength(password: string): 0 | 1 | 2 | 3 | 4 {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length;
  if (variety >= 2) score += 1;
  if (variety >= 3) score += 1;
  if (password.length < 8) score = Math.min(score, 1);
  return score as 0 | 1 | 2 | 3 | 4;
}
