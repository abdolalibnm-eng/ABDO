/**
 * THE ONE FILE TO CHANGE when moving off LocalStorage.
 *
 * To switch to Supabase:
 *   1. Create lib/repositories/supabase.ts exporting `supabaseRepositories: Repositories`
 *      (same interfaces as ./types.ts).
 *   2. Replace the import below with:
 *        import { supabaseRepositories as active } from "./supabase";
 * Stores, services and components only ever import `repositories` from here.
 */
import { localStorageRepositories as active } from "./localStorage";
import type { Repositories } from "./types";

export const repositories: Repositories = active;
export { RepositoryError } from "./types";
export type * from "./types";
