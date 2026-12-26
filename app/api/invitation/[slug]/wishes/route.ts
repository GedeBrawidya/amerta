import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createInvitationWish,
  getClientSubmissionBySlug,
  listInvitationWishesBySlug,
} from "@/lib/db/repository";
import { getDeviceCookieName } from "@/lib/private-link";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const createWishSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi.").max(100),
  attendance: z.string().trim().max(40).optional().default("Hadir"),
  guests: z.coerce.number().int().min(0).max(20).optional().default(1),
  eventChoice: z.string().trim().max(80).nullable().optional(),
  message: z.string().trim().min(1, "Ucapan wajib diisi.").max(600),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const rl = checkRateLimit({
    namespace: "wishes-read",
    identifier: getClientIp(req),
    limit: 90,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Terlalu banyak permintaan." },
      { status: 429 }
    );
  }

  const { slug } = await context.params;
  const submission = await getClientSubmissionBySlug(slug);
  if (!submission) {
    return NextResponse.json(
      { ok: false, error: "Undangan tidak ditemukan." },
      { status: 404 }
    );
  }

  // Protect guest wishes on private-link invitations unless caller has a bound device cookie or valid guest token
  if (submission.is_private_link) {
    const tokenParam = (req.nextUrl.searchParams.get("p") ?? "").trim();
    const cookieDeviceId = req.cookies.get(getDeviceCookieName(slug))?.value?.trim();
    const hasValidToken =
      Boolean(tokenParam) &&
      (submission.guests ?? []).some((g) => g.access_token === tokenParam);
    const hasBoundCookie =
      Boolean(cookieDeviceId) &&
      (submission.guests ?? []).some((g) =>
        (g.bound_devices ?? []).some((d) => d.device_id === cookieDeviceId)
      );
    if (!hasValidToken && !hasBoundCookie) {
      return NextResponse.json(
        { ok: false, error: "Akses privat diperlukan." },
        { status: 403 }
      );
    }
  }

  const wishes = await listInvitationWishesBySlug(slug, 200);
  return NextResponse.json(
    { ok: true, wishes },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const ip = getClientIp(req);
  const rl = checkRateLimit({
    namespace: "wishes-write",
    identifier: `${ip}:${slug}`,
    limit: 10,
    windowMs: 5 * 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Anda baru saja mengirim beberapa ucapan. Silakan tunggu sebentar sebelum mengirim lagi.",
      },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const submission = await getClientSubmissionBySlug(slug);
  if (!submission || submission.is_paused) {
    return NextResponse.json(
      { ok: false, error: "Undangan tidak tersedia." },
      { status: 404 }
    );
  }

  const raw = await req.json().catch(() => null);
  const parsed = createWishSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message ||
          "Data konfirmasi kehadiran tidak valid.",
      },
      { status: 400 }
    );
  }

  const created = await createInvitationWish({
    slug,
    submissionId: submission.id,
    name: parsed.data.name,
    attendance: parsed.data.attendance,
    guests: parsed.data.guests,
    eventChoice: parsed.data.eventChoice ?? null,
    message: parsed.data.message,
  });

  return NextResponse.json({ ok: true, wish: created });
}
