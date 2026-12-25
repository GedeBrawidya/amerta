import { NextRequest, NextResponse } from "next/server";
import { getOrCreatePendingAccessRequest } from "@/lib/access-requests";
import {
  bindGuestDeviceAndMarkOpened,
  getClientSubmissionBySlug,
} from "@/lib/db/repository";
import {
  generateDeviceId,
  getDeviceCookieName,
} from "@/lib/private-link";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const rl = checkRateLimit({
    namespace: "verify-access",
    identifier: getClientIp(req),
    limit: 30,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, status: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const { slug } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    p?: string;
    deviceId?: string;
  };
  const accessToken = (body.p ?? "").trim();
  const userAgent = req.headers.get("user-agent") ?? "";

  const submission = await getClientSubmissionBySlug(slug);
  if (!submission) {
    return NextResponse.json(
      { ok: false, status: "not_found" },
      { status: 404 }
    );
  }

  if (!submission.is_private_link) {
    return NextResponse.json({
      ok: true,
      status: "allowed",
      isPrivate: false,
    });
  }

  if (!accessToken) {
    return NextResponse.json(
      { ok: false, status: "missing_token" },
      { status: 403 }
    );
  }

  const guest = (submission.guests ?? []).find(
    (g) => g.access_token === accessToken
  );
  if (!guest) {
    return NextResponse.json(
      { ok: false, status: "invalid_token" },
      { status: 403 }
    );
  }

  const cookieName = getDeviceCookieName(slug);
  const existingCookieDevice = req.cookies.get(cookieName)?.value?.trim();
  const clientDeviceId = body.deviceId?.trim();
  const deviceId =
    existingCookieDevice || clientDeviceId || generateDeviceId();

  const boundDevices = guest.bound_devices ?? [];
  const isAlreadyBound = boundDevices.some((d) => d.device_id === deviceId);

  if (boundDevices.length === 0 || isAlreadyBound) {
    await bindGuestDeviceAndMarkOpened({
      slug,
      accessToken,
      deviceId,
      userAgent,
      approvedVia: isAlreadyBound ? "owner-approval" : "first-open",
    });

    const res = NextResponse.json({
      ok: true,
      status: "allowed",
      guestName: guest.name,
      deviceId,
    });
    res.cookies.set(cookieName, deviceId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return res;
  }

  if (submission.allow_access_requests === false) {
    const res = NextResponse.json(
      {
        ok: false,
        status: "requests_disabled",
        guestName: guest.name,
      },
      { status: 403 }
    );
    res.cookies.set(cookieName, deviceId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return res;
  }

  const accessReq = await getOrCreatePendingAccessRequest({
    submissionId: submission.id,
    guestId: guest.id,
    guestName: guest.name,
    deviceId,
    userAgent,
  });

  const res = NextResponse.json({
    ok: false,
    status: "needs_approval",
    guestName: guest.name,
    deviceId,
    requestCode: accessReq.request_code,
    expiresAt: accessReq.expires_at,
  });
  res.cookies.set(cookieName, deviceId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
