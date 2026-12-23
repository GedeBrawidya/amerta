import { NextResponse } from "next/server";
import { getClientSubmissionByToken } from "@/lib/db/repository";
import { ensureGuestTicketFields } from "@/lib/guest-ticket";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const submission = await getClientSubmissionByToken(token);
  if (!submission) {
    return NextResponse.json(
      { ok: false, error: "Not found" },
      { status: 404 }
    );
  }

  const guests = ensureGuestTicketFields(submission.guests ?? []);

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
