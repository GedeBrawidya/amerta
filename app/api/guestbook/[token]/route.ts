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
  const rl = checkRateLimit({
    namespace: "guestbook-poll",
    identifier: getClientIp(req),
    limit: 120,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const { token } = await context.params;
  const submission = await getClientSubmissionByOperatorKey(token);
  if (!submission) {
    return NextResponse.json(
      { ok: false, error: "Not found" },
      { status: 404 }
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
