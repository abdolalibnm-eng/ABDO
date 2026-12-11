import { createServerClient } from "@supabase/ssr";
import type { Database } from "./database.types";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "./env";

/** Minimal cookie access shared by middleware (request cookies) and server components (next/headers). */
export interface CookieAdapter {
  getAll(): { name: string; value: string }[];
  setAll(cookies: { name: string; value: string; options?: Record<string, unknown> }[]): void;
}

/**
 * Server-side check of the signed-in user's session (read from the auth cookies
 * the browser client writes). getUser() asks Supabase Auth to validate the JWT,
 * so a forged cookie cannot pass. Returns true only for the owner (role = admin).
 */
export async function isAdminSession(cookies: CookieAdapter): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  const supabase = createServerClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => cookies.getAll(),
      setAll: (list) => cookies.setAll(list),
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;
  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return data?.role === "admin";
}
