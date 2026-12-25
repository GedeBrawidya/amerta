import { NextRequest, NextResponse } from "next/server";
import {
  ensureSubmissionGuestTokens,
  getClientSubmissionByToken,
} from "@/lib/db/repository";
import {
  canUseBulkWa,
  getDailyBulkWaLimit,
  getPackageDisplayLabel,
} from "@/lib/package-gating";
import {
  buildGuestInvitationUrl,
  renderWaInviteMessage,
} from "@/lib/private-link";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getConfiguredWaProvider } from "@/lib/wa-gateway";
import {
  countTodayWaJobsBySubmission,
  enqueueWaBulkJobs,
  listWaJobsBySubmission,
  processDueWaJobs,
  retryWaJob,
} from "@/lib/wa-queue";

export async function GET(
  _req: NextRequest,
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

  const [jobs, sentToday] = await Promise.all([
    listWaJobsBySubmission(submission.id),
    countTodayWaJobsBySubmission(submission.id),
  ]);
  const dailyLimit = getDailyBulkWaLimit(submission);

  return NextResponse.json(
    {
      ok: true,
      canUseBulk: canUseBulkWa(submission),
      packageLabel: getPackageDisplayLabel(submission),
      provider: getConfiguredWaProvider(),
      dailyLimit,
      sentToday,
      remainingToday: Math.max(0, dailyLimit - sentToday),
      jobs,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const rl = checkRateLimit({
    namespace: "wa-bulk",
    identifier: getClientIp(req),
    limit: 20,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Terlalu banyak permintaan pengiriman dalam 1 menit." },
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

  if (!canUseBulkWa(submission)) {
    return NextResponse.json(
      {
        ok: false,
        code: "UPGRADE_REQUIRED",
        error:
          "Fitur Kirim Bulk WA Otomatis tersedia mulai paket Elve Premium. Silakan upgrade paket untuk mengaktifkan antrean pengiriman otomatis.",
      },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    guestIds?: string[];
    onlyUnsent?: boolean;
    customTemplate?: string;
    retryJobId?: string;
  };

  if (body.retryJobId) {
    const retried = await retryWaJob(submission.id, body.retryJobId);
    if (!retried) {
      return NextResponse.json(
        { ok: false, error: "Job tidak ditemukan." },
        { status: 404 }
      );
    }
    void processDueWaJobs({ submissionId: submission.id, limit: 1 }).catch(
      () => {}
    );
    return NextResponse.json({
      ok: true,
      message: `Job untuk ${retried.guest_name} dijadwalkan ulang.`,
      job: retried,
    });
  }

  const guests =
    (await ensureSubmissionGuestTokens(token)) ?? submission.guests ?? [];
  const selectedIds = Array.isArray(body.guestIds)
    ? new Set(body.guestIds)
    : null;

  const targetGuests = guests.filter((g) => {
    const hasPhone = g.phone.replace(/\D/g, "").length >= 8;
    if (!hasPhone) return false;
    if (selectedIds && selectedIds.size > 0) {
      return selectedIds.has(g.id);
    }
    if (body.onlyUnsent !== false) {
      return !g.sent;
    }
    return true;
  });

  if (targetGuests.length === 0) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Tidak ada tamu terpilih yang memiliki nomor WhatsApp valid (atau semuanya sudah dikirim).",
      },
      { status: 400 }
    );
  }

  const dailyLimit = getDailyBulkWaLimit(submission);
  const sentToday = await countTodayWaJobsBySubmission(submission.id);
  const remainingToday = Math.max(0, dailyLimit - sentToday);

  if (remainingToday <= 0) {
    return NextResponse.json(
      {
        ok: false,
        code: "DAILY_LIMIT_REACHED",
        error: `Kuota kirim otomatis hari ini sudah habis (${sentToday}/${dailyLimit} pesan). Silakan lanjutkan besok atau gunakan Mode Antrean Cepat (wa.me).`,
      },
      { status: 429 }
    );
  }

  const cappedTargets = targetGuests.slice(0, remainingToday);
  const truncatedCount = targetGuests.length - cappedTargets.length;

  const origin = req.nextUrl.origin;
  const template = body.customTemplate ?? submission.wa_invite_template;

  const items = cappedTargets.map((guest) => {
    const invitationUrl = buildGuestInvitationUrl({
      origin,
      slug: submission.client_slug,
      token: submission.token,
      guest,
      isPrivate: Boolean(submission.is_private_link),
    });
    const message = renderWaInviteMessage(template, {
      guestName: guest.name,
      coupleLabel: submission.client_label,
      invitationUrl,
      qrCode: guest.qrCode,
    });
    return {
      guestId: guest.id,
      guestName: guest.name,
      phone: guest.phone,
      message,
    };
  });

  const jobs = await enqueueWaBulkJobs({
    submissionId: submission.id,
    items,
  });

  // Trigger processing the first due message immediately (non-blocking for remaining staggered jobs)
  void processDueWaJobs({ submissionId: submission.id, limit: 1 }).catch(
    () => {}
  );

  const noteTruncated =
    truncatedCount > 0
      ? ` (${truncatedCount} tamu lainnya melebihi sisa kuota harian ${remainingToday} dan bisa dilanjutkan besok.)`
      : "";

  return NextResponse.json({
    ok: true,
    queuedCount: jobs.length,
    dailyLimit,
    sentToday: sentToday + jobs.length,
    remainingToday: Math.max(0, remainingToday - jobs.length),
    provider: getConfiguredWaProvider(),
    message: `${jobs.length} pesan ditambahkan ke antrean dengan jeda acak 15–45 detik antar pesan.${noteTruncated}`,
    jobs,
  });
}
