import { NextRequest, NextResponse } from "next/server";
import { constantTimeEquals, getAdminSession } from "@/lib/auth/session";
import { getPgClient, isDatabaseConfigured } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/db/supabase-server";

function hasHealthSecret(req: NextRequest): boolean {
  const secret =
    process.env.HEALTH_SECRET || process.env.REVALIDATE_SECRET || "";
  if (!secret) return false;
  const auth = req.headers.get("authorization") ?? "";
  const headerSecret = req.headers.get("x-health-secret") ?? "";
  return (
    Boolean(auth && constantTimeEquals(auth, `Bearer ${secret}`)) ||
    Boolean(headerSecret && constantTimeEquals(headerSecret, secret))
  );
}

export async function GET(request: NextRequest) {
  const checkDb = request.nextUrl.searchParams.get("db") === "1";

  if (!checkDb) {
    return NextResponse.json({
      status: "ok",
      database: isDatabaseConfigured() ? "postgres" : "local-json",
      supabase: isSupabaseConfigured(),
    });
  }

  const isAuthorized =
    process.env.NODE_ENV !== "production" ||
    hasHealthSecret(request) ||
    Boolean(await getAdminSession());

  const pg = getPgClient();
  if (!pg) {
    return NextResponse.json(
      {
        status: process.env.NODE_ENV === "production" ? "degraded" : "ok",
        database: "local-json",
        ...(isAuthorized
          ? { dbCheck: { ok: false, error: "DATABASE_URL not configured" } }
          : {}),
      },
      { status: process.env.NODE_ENV === "production" ? 503 : 200 }
    );
  }

  const start = Date.now();
  try {
    const rows = await pg<{ ok: number; products: number }[]>`
      SELECT 1 AS ok, (SELECT COUNT(*)::int FROM products) AS products
    `;
    return NextResponse.json({
      status: "ok",
      database: "postgres",
      dbCheck: {
        ok: true,
        ms: Date.now() - start,
        ...(isAuthorized ? { row: rows[0] ?? null } : {}),
      },
    });
  } catch (err) {
    const e = err as Error & { code?: string };
    return NextResponse.json(
      {
        status: "error",
        database: "postgres",
        dbCheck: {
          ok: false,
          ms: Date.now() - start,
          ...(isAuthorized
            ? { code: e.code ?? null, error: e.message || String(err) }
            : {}),
        },
      },
      { status: 500 }
    );
  }
}
