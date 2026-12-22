import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth/session";
import { getAnalyticsSummary, recordAnalyticsEvent } from "@/lib/db/repository";

const analyticsPayloadSchema = z.object({
  event_name: z.enum([
    "page_view",
    "cta_whatsapp",
    "see_detail",
    "view_demo",
    "catalog_filter",
    "scroll_depth_60",
  ]),
  product_id: z.string().max(120).nullable().optional(),
  product_name: z.string().max(160).nullable().optional(),
  metadata: z
    .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
    .optional(),
});

export async function POST(request: NextRequest) {
  try {
    const json = await request.json();
    const parsed = analyticsPayloadSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
    }
    await recordAnalyticsEvent(parsed.data);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const summary = await getAnalyticsSummary();
  return NextResponse.json(summary);
}
