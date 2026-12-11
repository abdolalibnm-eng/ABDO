/**
 * Public Supabase settings. Both values are safe to ship to the browser:
 * the anon key only grants what the Row Level Security policies in
 * supabase/schema.sql allow. The service role key must NEVER be used in this
 * app (it bypasses RLS); it is not read anywhere in the codebase.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseConfigured = SUPABASE_URL !== "" && SUPABASE_ANON_KEY !== "";

/** Public storage bucket for product photos (see schema.sql). */
export const PRODUCT_IMAGES_BUCKET = "product-images";
