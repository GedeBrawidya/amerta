import { NextResponse, type NextRequest } from "next/server";
import { verifySupabaseProxySession } from "./lib/auth/proxy-supabase";
import {
  INACTIVITY_TIMEOUT_MS,
  LAST_ACTIVE_COOKIE,
  SESSION_COOKIE_NAME,
  verifyAdminToken,
} from "./lib/auth/token";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  const headers = new Headers(request.headers);
  const isLoginRoute = pathname === "/admin/login";

  const lastActiveRaw = request.cookies.get(LAST_ACTIVE_COOKIE)?.value;
  const timedOut =
    Boolean(lastActiveRaw) &&
    !Number.isNaN(Number(lastActiveRaw)) &&
    Date.now() - Number(lastActiveRaw) > INACTIVITY_TIMEOUT_MS;

  let authenticated = false;
  let response = NextResponse.next({ request: { headers } });

  if (!timedOut) {
    const supabaseCheck = await verifySupabaseProxySession(request, response);
    response = supabaseCheck.response;
    authenticated = supabaseCheck.authenticated;

    if (!authenticated) {
      const localToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
      const verified = await verifyAdminToken(localToken);
      if (verified) {
        authenticated = true;
      }
    }
  }

  if (!authenticated && !isLoginRoute) {
    const loginUrl = new URL("/admin/login", request.url);
    if (timedOut) {
      loginUrl.searchParams.set("expired", "1");
    }
    const redirectRes = NextResponse.redirect(loginUrl);
    redirectRes.headers.set("X-Robots-Tag", "noindex, nofollow");
    if (timedOut) {
      redirectRes.cookies.delete(SESSION_COOKIE_NAME);
      redirectRes.cookies.delete(LAST_ACTIVE_COOKIE);
    }
    return redirectRes;
  }

  if (authenticated && isLoginRoute) {
    const adminUrl = new URL("/admin", request.url);
    const redirectRes = NextResponse.redirect(adminUrl);
    redirectRes.headers.set("X-Robots-Tag", "noindex, nofollow");
    return redirectRes;
  }

  if (authenticated) {
    response.cookies.set(LAST_ACTIVE_COOKIE, String(Date.now()), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
  }

  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
