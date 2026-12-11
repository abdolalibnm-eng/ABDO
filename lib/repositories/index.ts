/**
 * The active persistence backend. Stores, services and components only ever
 * import `repositories` from here, so a different backend means changing this
 * one import (it must implement the interfaces in ./types.ts).
 */
import { supabaseRepositories as active } from "./supabase";
import type { Repositories } from "./types";

export const repositories: Repositories = active;
export { RepositoryError } from "./types";
export type * from "./types";
