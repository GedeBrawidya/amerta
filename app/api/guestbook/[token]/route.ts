import { NextRequest, NextResponse } from "next/server";
import { getClientSubmissionByOperatorKey } from "@/lib/db/repository";
import {
  ensureGuestTicketFields,
  sanitizeGuestForOperator,
} from "@/lib/guest-ticket";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const ip = getClientIp(req);
  // Key rate limit per (IP, event-token) with venue-WiFi-friendly ceiling so multiple WO phones + Welcome TVs on 1 hotspot never 429
  const rl = checkRateLimit({
    namespace: "guestbook-poll",
    identifier: `${ip}:${token.slice(0, 16)}`,
    limit: 360,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const submission = await getClientSubmissionByOperatorKey(token);
  if (!submission) {
    return NextResponse.json(
      { ok: false, error: "Not found" },
      { status: 404 }
    );
  }

  // Lightweight conditional poll: if caller sends ?since=<lastCheckinAt> and nothing changed, skip serializing 1,000+ guests
  const since = req.nextUrl.searchParams.get("since");
  if (since && submission.last_checkin_at && since === submission.last_checkin_at) {
    return NextResponse.json(
      {
        ok: true,
        unchanged: true,
        lastCheckinGuestId: submission.last_checkin_guest_id ?? null,
        lastCheckinAt: submission.last_checkin_at,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }

  const isDirectClientOwner = submission.token === token;
  const normalized = ensureGuestTicketFields(submission.guests ?? []);
  // Strip private-link secrets (access_token, bound_devices) & phone numbers when polled via operator/TV key
  const guests = normalized.map((g) => {
    const clean = sanitizeGuestForOperator(g);
    return isDirectClientOwner ? clean : { ...clean, phone: "" };
  });

  return NextResponse.json(
    {
      ok: true,
      clientLabel: submission.client_label,
      clientSlug: submission.client_slug,
      tier: submission.guest_system_tier ?? "default",
      akadInfo: submission.akad_info,
      resepsiInfo: submission.resepsi_info,
      guests,
      lastCheckinGuestId: submission.last_checkin_guest_id ?? null,
      lastCheckinAt: submission.last_checkin_at ?? null,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
