import { NextRequest, NextResponse } from "next/server";
import {
  listAccessRequestsBySubmission,
  resolveAccessRequest,
} from "@/lib/access-requests";
import {
  addApprovedDeviceToGuest,
  getClientSubmissionByToken,
} from "@/lib/db/repository";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const submission = await getClientSubmissionByToken(token);
  if (!submission) {
    return NextResponse.json(
      { ok: false, error: "Link klien tidak ditemukan." },
      { status: 404 }
    );
  }

  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase();
  const requests = await listAccessRequestsBySubmission(submission.id);
  const filtered = q
    ? requests.filter(
        (r) =>
          r.request_code.toLowerCase().includes(q) ||
          r.guest_name.toLowerCase().includes(q) ||
          r.device_label.toLowerCase().includes(q)
      )
    : requests;

  return NextResponse.json(
    {
      ok: true,
      allowAccessRequests: submission.allow_access_requests ?? true,
      requests: filtered,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const rl = checkRateLimit({
    namespace: "access-requests-patch",
    identifier: getClientIp(req),
    limit: 40,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Terlalu banyak permintaan." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const { token } = await context.params;
  const submission = await getClientSubmissionByToken(token);
  if (!submission) {
    return NextResponse.json(
      { ok: false, error: "Link klien tidak ditemukan." },
      { status: 404 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    requestId?: string;
    decision?: "approved" | "rejected";
  };

  if (
    !body.requestId ||
    (body.decision !== "approved" && body.decision !== "rejected")
  ) {
    return NextResponse.json(
      { ok: false, error: "Parameter requestId dan decision tidak valid." },
      { status: 400 }
    );
  }

  const updated = await resolveAccessRequest({
    submissionId: submission.id,
    requestId: body.requestId,
    decision: body.decision,
  });

  if (!updated) {
    return NextResponse.json(
      { ok: false, error: "Permintaan akses tidak ditemukan." },
      { status: 404 }
    );
  }

  if (body.decision === "approved") {
    await addApprovedDeviceToGuest({
      submissionId: submission.id,
      guestId: updated.guest_id,
      deviceId: updated.device_id,
      deviceLabel: updated.device_label,
    });
  }

  return NextResponse.json({
    ok: true,
    request: updated,
    message:
      body.decision === "approved"
        ? `Akses perangkat untuk ${updated.guest_name} disetujui.`
        : `Permintaan akses ${updated.request_code} ditolak.`,
  });
}
