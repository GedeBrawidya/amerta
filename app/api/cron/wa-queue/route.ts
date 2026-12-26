import { NextRequest, NextResponse } from "next/server";
import { constantTimeEquals } from "@/lib/auth/session";
import { processDueWaJobs } from "@/lib/wa-queue";

function isAuthorized(req: NextRequest): boolean {
  const secret =
    process.env.WA_QUEUE_SECRET || process.env.REVALIDATE_SECRET || "";
  if (!secret) {
    // Allow in local dev when secret is unset
    return process.env.NODE_ENV !== "production";
  }
  const auth = req.headers.get("authorization") ?? "";
  const headerSecret = req.headers.get("x-queue-secret") ?? "";
  if (
    (auth && constantTimeEquals(auth, `Bearer ${secret}`)) ||
    (headerSecret && constantTimeEquals(headerSecret, secret))
  ) {
    return true;
  }
  // Only allow query param secret outside production so secrets don't leak into access logs
  if (process.env.NODE_ENV !== "production") {
    const querySecret = req.nextUrl.searchParams.get("secret") ?? "";
    return Boolean(querySecret && constantTimeEquals(querySecret, secret));
  }
  return false;
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  const limitParam = Number.parseInt(
    req.nextUrl.searchParams.get("limit") ?? "10",
    10
  );
  const limit = Number.isFinite(limitParam)
    ? Math.min(50, Math.max(1, limitParam))
    : 10;

  const summary = await processDueWaJobs({ limit });
  return NextResponse.json({
    ok: true,
    ...summary,
    processedAt: new Date().toISOString(),
  });
}

export async function GET(req: NextRequest) {
  return POST(req);
}
