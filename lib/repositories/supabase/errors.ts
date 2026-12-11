import { RepositoryError, type RepositoryErrorCode } from "../types";

interface PostgrestLikeError {
  code?: string;
  message?: string;
}

/** Maps Postgres / PostgREST / Storage errors to RepositoryError codes. */
export function toRepositoryError(error: unknown): RepositoryError {
  if (error instanceof RepositoryError) return error;
  const e = (error ?? {}) as PostgrestLikeError;
  const message = e.message ?? "unknown";
  let code: RepositoryErrorCode = "unknown";
  switch (e.code) {
    case "23505":
      code = "conflict";
      break;
    case "42501":
    case "PGRST301":
      code = "forbidden";
      break;
    case "PGRST116":
    case "P0002":
      code = "not-found";
      break;
    case "22023":
    case "23514":
    case "22P02":
      code = "invalid";
      break;
    default:
      if (/fetch|network/i.test(message)) code = "network";
  }
  return new RepositoryError(code, message);
}

/** Throws on error; for calls that always return data (lists, single rows, scalar RPCs). */
export function check<T>(result: { data: T | null; error: unknown }): T {
  if (result.error) throw toRepositoryError(result.error);
  if (result.data === null) throw new RepositoryError("not-found");
  return result.data;
}

/** Throws on error; for calls that may legitimately return nothing (maybeSingle, void RPCs). */
export function checkMaybe<T>(result: { data: T | null; error: unknown }): T | null {
  if (result.error) throw toRepositoryError(result.error);
  return result.data;
}
