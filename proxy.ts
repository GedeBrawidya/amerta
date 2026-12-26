import { NextResponse, type NextRequest } from "next/server";
import { verifySupabaseProxySession } from "./lib/auth/proxy-supabase";
import {
  INACTIVITY_TIMEOUT_MS,
  LAST_ACTIVE_COOKIE,
  SESSION_COOKIE_NAME,
  verifyAdminToken,
} from "./lib/auth/token";

const CUSTOM_ADMIN_LOGIN_PATH = "/gerbang-elve";
const CUSTOM_ADMIN_DASHBOARD_PATH = "/gerbang-elve/panel";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminRoute = pathname.startsWith(CUSTOM_ADMIN_DASHBOARD_PATH);
  const isLoginRoute = pathname === CUSTOM_ADMIN_LOGIN_PATH;

  if (!isAdminRoute && !isLoginRoute) {
    return NextResponse.next();
  }

  const headers = new Headers(request.headers);

  const lastActiveRaw = request.cookies.get(LAST_ACTIVE_COOKIE)?.value;
  const lastActiveNum = Number(lastActiveRaw);
  const now = Date.now();
  const timedOut =
    Boolean(lastActiveRaw) &&
    (Number.isNaN(lastActiveNum) ||
      now - lastActiveNum > INACTIVITY_TIMEOUT_MS ||
      lastActiveNum > now + 60_000);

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
    if (timedOut) {
      const redirectRes = NextResponse.redirect(
        new URL(`${CUSTOM_ADMIN_LOGIN_PATH}?expired=1`, request.url)
      );
      redirectRes.headers.set("X-Robots-Tag", "noindex, nofollow");
      redirectRes.cookies.delete(SESSION_COOKIE_NAME);
      redirectRes.cookies.delete(LAST_ACTIVE_COOKIE);
      return redirectRes;
    }
    const notFoundRes = NextResponse.rewrite(new URL("/_not-found", request.url), {
      status: 404,
    });
    notFoundRes.headers.set("X-Robots-Tag", "noindex, nofollow");
    return notFoundRes;
  }

  if (authenticated && isLoginRoute) {
    const adminUrl = new URL(CUSTOM_ADMIN_DASHBOARD_PATH, request.url);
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
  matcher: ["/gerbang-elve", "/gerbang-elve/panel/:path*"],
};
