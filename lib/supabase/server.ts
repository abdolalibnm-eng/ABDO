import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "./env";

/**
 * Anonymous server client for public data (metadata, sitemap, JSON-LD).
 * It carries no user session, so it sees exactly what RLS shows to anyone.
 * Returns null when Supabase is not configured so builds still succeed.
 */
export function getPublicServerSupabase() {
  if (!isSupabaseConfigured) return null;
  return createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
