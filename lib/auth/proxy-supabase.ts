import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function verifySupabaseProxySession(
  request: NextRequest,
  initialResponse: NextResponse
): Promise<{ authenticated: boolean; response: NextResponse }> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnon) {
    return { authenticated: false, response: initialResponse };
  }

  let response = initialResponse;
  const supabase = createServerClient(supabaseUrl, supabaseAnon, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request: { headers: request.headers },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) {
    return { authenticated: false, response };
  }

  const allowlist = process.env.ADMIN_ALLOWED_EMAILS;
  if (!allowlist || !allowlist.trim()) {
    return { authenticated: true, response };
  }

  const allowed = allowlist
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .includes(data.user.email.toLowerCase());

  return { authenticated: allowed, response };
}
