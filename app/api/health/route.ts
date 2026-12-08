import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db/client";
import { isSupabaseConfigured } from "@/lib/db/supabase-server";

export function GET() {
  return NextResponse.json({
    status: "ok",
    database: isDatabaseConfigured() ? "postgres" : "local-json",
    supabase: isSupabaseConfigured(),
  });
}
