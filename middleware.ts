import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_BASE } from "@/lib/admin/routes";
import { isAdminSession } from "@/lib/supabase/session";

/**
 * Guards the hidden owner panel. Anyone who is not the admin gets the store's
 * ordinary 404 page (a rewrite to a path that does not exist), never an
 * "access denied" screen, so the panel's existence is not revealed.
 * Data access is still enforced by Row Level Security in Postgres.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname !== ADMIN_BASE && !pathname.startsWith(`${ADMIN_BASE}/`)) return NextResponse.next();

  let response = NextResponse.next({ request });

  const allowed = await isAdminSession({
    getAll: () => request.cookies.getAll(),
    setAll: (cookies) => {
      // Refreshed session tokens: forward to the page render and back to the browser.
      for (const { name, value } of cookies) request.cookies.set(name, value);
      response = NextResponse.next({ request });
      for (const { name, value, options } of cookies) response.cookies.set(name, value, options);
    },
  }).catch(() => false);

  if (!allowed) {
    const url = request.nextUrl.clone();
    url.pathname = "/404";
    url.search = "";
    response = NextResponse.rewrite(url, { status: 404 });
  }

  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

// The matcher is shipped to the browser in Next's client runtime, so it must not
// name the hidden route. It matches every page; the path check above returns
// immediately (no network call) for anything outside the owner panel.
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml).*)"],
};
