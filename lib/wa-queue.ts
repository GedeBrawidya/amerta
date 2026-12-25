import crypto from "node:crypto";
import { and, asc, eq, lte, sql } from "drizzle-orm";
import { getDb } from "./db/client";
import { mutateLocalStore, readLocalStore } from "./db/local-store";
import { waSendJobs } from "./db/schema";
import { getConfiguredWaProvider, sendWhatsAppMessage } from "./wa-gateway";
import type { WaSendJob, WaSendJobStatus } from "./types";

const MIN_DELAY_SEC = 15;
const MAX_DELAY_SEC = 45;

function randomDelayMs(): number {
  const range = MAX_DELAY_SEC - MIN_DELAY_SEC + 1;
  const sec = MIN_DELAY_SEC + (crypto.randomBytes(1)[0] % range);
  return sec * 1000;
}

function mapRowToJob(row: typeof waSendJobs.$inferSelect): WaSendJob {
  return {
    id: row.id,
    submission_id: row.submissionId,
    guest_id: row.guestId,
    guest_name: row.guestName,
    phone: row.phone,
    message: row.message,
    provider: row.provider,
    status: row.status as WaSendJobStatus,
    attempts: row.attempts,
    max_attempts: row.maxAttempts,
    scheduled_at: row.scheduledAt.toISOString(),
    sent_at: row.sentAt ? row.sentAt.toISOString() : null,
    last_error: row.lastError,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

export async function enqueueWaBulkJobs(input: {
  submissionId: string;
  items: { guestId: string; guestName: string; phone: string; message: string }[];
}): Promise<WaSendJob[]> {
  if (input.items.length === 0) return [];
  const provider = getConfiguredWaProvider();
  const now = Date.now();
  let cursor = now;

  const jobs: WaSendJob[] = input.items.map((item, index) => {
    // First message starts immediately; subsequent ones stagger randomly 15-45s
    if (index > 0) {
      cursor += randomDelayMs();
    }
    const isoNow = new Date(now).toISOString();
    return {
      id: `waj-${crypto.randomUUID()}`,
      submission_id: input.submissionId,
      guest_id: item.guestId,
      guest_name: item.guestName,
      phone: item.phone,
      message: item.message,
      provider,
      status: "queued",
      attempts: 0,
      max_attempts: 3,
      scheduled_at: new Date(cursor).toISOString(),
      sent_at: null,
      last_error: null,
      created_at: isoNow,
      updated_at: isoNow,
    };
  });

  const db = getDb();
  if (db) {
    try {
      await db.insert(waSendJobs).values(
        jobs.map((j) => ({
          id: j.id,
          submissionId: j.submission_id,
          guestId: j.guest_id,
          guestName: j.guest_name,
          phone: j.phone,
          message: j.message,
          provider: j.provider,
          status: j.status,
          attempts: j.attempts,
          maxAttempts: j.max_attempts,
          scheduledAt: new Date(j.scheduled_at),
          sentAt: null,
          lastError: null,
          createdAt: new Date(j.created_at),
          updatedAt: new Date(j.updated_at),
        }))
      );
      return jobs;
    } catch (err) {
      console.warn(
        "[amerta/wa-queue] PG insert fallback to local store:",
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  await mutateLocalStore((store) => {
    const existing = store.wa_send_jobs ?? [];
    store.wa_send_jobs = [...jobs, ...existing].slice(0, 3000);
  });
  return jobs;
}

export async function listWaJobsBySubmission(
  submissionId: string
): Promise<WaSendJob[]> {
  const db = getDb();
  if (db) {
    try {
      const rows = await db
        .select()
        .from(waSendJobs)
        .where(eq(waSendJobs.submissionId, submissionId))
        .orderBy(sql`${waSendJobs.createdAt} DESC`)
        .limit(500);
      return rows.map(mapRowToJob);
    } catch {
      // Fallback below
    }
  }
  const store = await readLocalStore();
  return (store.wa_send_jobs ?? [])
    .filter((j) => j.submission_id === submissionId)
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    .slice(0, 500);
}

export async function countTodayWaJobsBySubmission(
  submissionId: string
): Promise<number> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const startIso = startOfDay.getTime();

  const jobs = await listWaJobsBySubmission(submissionId);
  return jobs.filter((j) => {
    const createdTs = new Date(j.created_at).getTime();
    return createdTs >= startIso && j.status !== "failed";
  }).length;
}

export async function retryWaJob(
  submissionId: string,
  jobId: string
): Promise<WaSendJob | null> {
  const now = new Date();
  const db = getDb();
  if (db) {
    try {
      const [updated] = await db
        .update(waSendJobs)
        .set({
          status: "queued",
          scheduledAt: now,
          lastError: null,
          updatedAt: now,
        })
        .where(
          and(
            eq(waSendJobs.id, jobId),
            eq(waSendJobs.submissionId, submissionId)
          )
        )
        .returning();
      return updated ? mapRowToJob(updated) : null;
    } catch {
      // Fallback below
    }
  }

  return mutateLocalStore((store) => {
    const list = store.wa_send_jobs ?? [];
    const idx = list.findIndex(
      (j) => j.id === jobId && j.submission_id === submissionId
    );
    if (idx < 0) return null;
    const next: WaSendJob = {
      ...list[idx],
      status: "queued",
      scheduled_at: now.toISOString(),
      last_error: null,
      updated_at: now.toISOString(),
    };
    list[idx] = next;
    store.wa_send_jobs = list;
    return next;
  });
}

async function markGuestSentAfterJob(
  submissionId: string,
  guestId: string,
  sentAtIso: string
): Promise<void> {
  await mutateLocalStore((store) => {
    const sIdx = store.client_submissions.findIndex(
      (s) => s.id === submissionId
    );
    if (sIdx < 0) return;
    const sub = store.client_submissions[sIdx];
    const guests = (sub.guests ?? []).map((g) =>
      g.id === guestId
        ? {
            ...g,
            sent: true,
            sent_at: g.sent_at || sentAtIso,
          }
        : g
    );
    store.client_submissions[sIdx] = { ...sub, guests };
  });
}

export async function processDueWaJobs(opts?: {
  limit?: number;
  submissionId?: string;
}): Promise<{
  processed: number;
  sent: number;
  failed: number;
}> {
  const limit = opts?.limit ?? 10;
  const now = new Date();
  let processed = 0;
  let sent = 0;
  let failed = 0;

  const db = getDb();
  if (db) {
    try {
      const conditions = [
        eq(waSendJobs.status, "queued"),
        lte(waSendJobs.scheduledAt, now),
      ];
      if (opts?.submissionId) {
        conditions.push(eq(waSendJobs.submissionId, opts.submissionId));
      }
      const dueRows = await db
        .select()
        .from(waSendJobs)
        .where(and(...conditions))
        .orderBy(asc(waSendJobs.scheduledAt))
        .limit(limit);

      for (const row of dueRows) {
        // Atomically claim the job
        const [claimed] = await db
          .update(waSendJobs)
          .set({
            status: "sending",
            attempts: row.attempts + 1,
            updatedAt: new Date(),
          })
          .where(and(eq(waSendJobs.id, row.id), eq(waSendJobs.status, "queued")))
          .returning();

        if (!claimed) continue;
        processed++;

        const result = await sendWhatsAppMessage({
          jobId: claimed.id,
          guestName: claimed.guestName,
          phone: claimed.phone,
          message: claimed.message,
        });

        const doneAt = new Date();
        if (result.ok) {
          sent++;
          await db
            .update(waSendJobs)
            .set({
              status: "sent",
              provider: result.provider,
              sentAt: doneAt,
              lastError: null,
              updatedAt: doneAt,
            })
            .where(eq(waSendJobs.id, claimed.id));
          await markGuestSentAfterJob(
            claimed.submissionId,
            claimed.guestId,
            doneAt.toISOString()
          );
        } else {
          failed++;
          await db
            .update(waSendJobs)
            .set({
              status: "failed",
              provider: result.provider,
              lastError: result.error ?? "Gagal mengirim pesan",
              updatedAt: doneAt,
            })
            .where(eq(waSendJobs.id, claimed.id));
        }
      }

      return { processed, sent, failed };
    } catch (err) {
      console.warn(
        "[amerta/wa-queue] PG process fallback to local store:",
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  // Local store fallback
  const claimedJobs = await mutateLocalStore((store) => {
    const list = store.wa_send_jobs ?? [];
    const due = list
      .filter(
        (j) =>
          j.status === "queued" &&
          new Date(j.scheduled_at).getTime() <= now.getTime() &&
          (!opts?.submissionId || j.submission_id === opts.submissionId)
      )
      .sort(
        (a, b) =>
          new Date(a.scheduled_at).getTime() -
          new Date(b.scheduled_at).getTime()
      )
      .slice(0, limit);

    const updated: WaSendJob[] = [];
    for (const j of due) {
      j.status = "sending";
      j.attempts += 1;
      j.updated_at = new Date().toISOString();
      updated.push({ ...j });
    }
    store.wa_send_jobs = list;
    return updated;
  });

  for (const job of claimedJobs) {
    processed++;
    const result = await sendWhatsAppMessage({
      jobId: job.id,
      guestName: job.guest_name,
      phone: job.phone,
      message: job.message,
    });
    const doneIso = new Date().toISOString();
    if (result.ok) {
      sent++;
      await mutateLocalStore((store) => {
        const target = (store.wa_send_jobs ?? []).find((j) => j.id === job.id);
        if (target) {
          target.status = "sent";
          target.provider = result.provider;
          target.sent_at = doneIso;
          target.last_error = null;
          target.updated_at = doneIso;
        }
      });
      await markGuestSentAfterJob(job.submission_id, job.guest_id, doneIso);
    } else {
      failed++;
      await mutateLocalStore((store) => {
        const target = (store.wa_send_jobs ?? []).find((j) => j.id === job.id);
        if (target) {
          target.status = "failed";
          target.provider = result.provider;
          target.last_error = result.error ?? "Gagal mengirim pesan";
          target.updated_at = doneIso;
        }
      });
    }
  }

  return { processed, sent, failed };
}
