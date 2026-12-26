import { NextRequest, NextResponse } from "next/server";
import { getAccessRequestByCode } from "@/lib/access-requests";
import {
  bindGuestDeviceAndMarkOpened,
  getClientSubmissionBySlug,
} from "@/lib/db/repository";
import { getDeviceCookieName } from "@/lib/private-link";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const rl = checkRateLimit({
    namespace: "access-status",
    identifier: getClientIp(req),
    limit: 60,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Terlalu banyak permintaan." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const { slug } = await context.params;
  const code = (req.nextUrl.searchParams.get("code") ?? "").trim().toUpperCase();
  const accessToken = (req.nextUrl.searchParams.get("p") ?? "").trim();

  if (!code) {
    return NextResponse.json(
      { ok: false, error: "Kode permintaan wajib diisi." },
      { status: 400 }
    );
  }

  const submission = await getClientSubmissionBySlug(slug);
  if (!submission) {
    return NextResponse.json(
      { ok: false, error: "Undangan tidak ditemukan." },
      { status: 404 }
    );
  }

  const accessReq = await getAccessRequestByCode(submission.id, code);
  if (!accessReq) {
    return NextResponse.json(
      { ok: false, status: "not_found" },
      { status: 404 }
    );
  }

  const isExpired =
    accessReq.status === "pending" &&
    new Date(accessReq.expires_at).getTime() <= Date.now();
  const status = isExpired ? "expired" : accessReq.status;

  if (status === "approved" && accessToken) {
    // Verify that the provided accessToken belongs to the exact guest who requested approval (prevents cross-guest token hijack)
    const matchedGuest = (submission.guests ?? []).find(
      (g) => g.access_token === accessToken
    );
    if (!matchedGuest || matchedGuest.id !== accessReq.guest_id) {
      return NextResponse.json(
        { ok: false, error: "Token tamu tidak cocok dengan permintaan akses." },
        { status: 403 }
      );
    }

    await bindGuestDeviceAndMarkOpened({
      slug,
      accessToken,
      deviceId: accessReq.device_id,
      userAgent: req.headers.get("user-agent") ?? accessReq.device_label,
      approvedVia: "owner-approval",
    });

    const res = NextResponse.json(
      { ok: true, status: "approved", requestCode: accessReq.request_code },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
    res.cookies.set(getDeviceCookieName(slug), accessReq.device_id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return res;
  }

  return NextResponse.json(
    {
      ok: true,
      status,
      requestCode: accessReq.request_code,
      expiresAt: accessReq.expires_at,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
