import { NextRequest, NextResponse } from "next/server";
import { getPgClient, isDatabaseConfigured } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/db/supabase-server";

export async function GET(request: NextRequest) {
  const checkDb = request.nextUrl.searchParams.get("db") === "1";

  if (!checkDb) {
    return NextResponse.json({
      status: "ok",
      database: isDatabaseConfigured() ? "postgres" : "local-json",
      supabase: isSupabaseConfigured(),
    });
  }

  const pg = getPgClient();
  if (!pg) {
    return NextResponse.json({
      status: "ok",
      database: "local-json",
      dbCheck: { ok: false, error: "DATABASE_URL not configured" },
    });
  }

  const start = Date.now();
  let host = "unknown";
  let port = "5432";
  try {
    const u = new URL(process.env.DATABASE_URL!);
    host = u.hostname;
    port = u.port || "5432";
  } catch {
    // ignore URL parse error
  }

  try {
    const rows = await pg<{ ok: number; products: number }[]>`
      SELECT 1 AS ok, (SELECT COUNT(*)::int FROM products) AS products
    `;
    return NextResponse.json({
      status: "ok",
      database: "postgres",
      host,
      port,
      dbCheck: { ok: true, ms: Date.now() - start, row: rows[0] ?? null },
    });
  } catch (err) {
    const e = err as Error & { code?: string };
    return NextResponse.json(
      {
        status: "error",
        database: "postgres",
        host,
        port,
        dbCheck: {
          ok: false,
          ms: Date.now() - start,
          code: e.code ?? null,
          error: e.message || String(err),
        },
      },
      { status: 500 }
    );
  }
}
