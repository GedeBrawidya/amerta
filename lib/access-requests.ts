import crypto from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "./db/client";
import { mutateLocalStore, readLocalStore } from "./db/local-store";
import { guestAccessRequests } from "./db/schema";
import {
  ACCESS_REQUEST_TTL_MS,
  generateAccessRequestCode,
  parseDeviceLabel,
} from "./private-link";
import type {
  GuestAccessRequest,
  GuestAccessRequestStatus,
} from "./types";

function mapRow(
  row: typeof guestAccessRequests.$inferSelect
): GuestAccessRequest {
  return {
    id: row.id,
    submission_id: row.submissionId,
    guest_id: row.guestId,
    guest_name: row.guestName,
    request_code: row.requestCode,
    device_id: row.deviceId,
    device_label: row.deviceLabel,
    status: row.status as GuestAccessRequestStatus,
    expires_at: row.expiresAt.toISOString(),
    created_at: row.createdAt.toISOString(),
    resolved_at: row.resolvedAt ? row.resolvedAt.toISOString() : null,
  };
}

export async function getOrCreatePendingAccessRequest(input: {
  submissionId: string;
  guestId: string;
  guestName: string;
  deviceId: string;
  userAgent?: string | null;
}): Promise<GuestAccessRequest> {
  const now = new Date();
  const deviceLabel = parseDeviceLabel(input.userAgent);
  const db = getDb();

  if (db) {
    try {
      const existingRows = await db
        .select()
        .from(guestAccessRequests)
        .where(
          and(
            eq(guestAccessRequests.submissionId, input.submissionId),
            eq(guestAccessRequests.guestId, input.guestId),
            eq(guestAccessRequests.deviceId, input.deviceId)
          )
        )
        .orderBy(desc(guestAccessRequests.createdAt))
        .limit(5);

      const activePending = existingRows.find(
        (r) => r.status === "pending" && r.expiresAt.getTime() > now.getTime()
      );
      if (activePending) return mapRow(activePending);

      const request: GuestAccessRequest = {
        id: `gar-${crypto.randomUUID()}`,
        submission_id: input.submissionId,
        guest_id: input.guestId,
        guest_name: input.guestName,
        request_code: generateAccessRequestCode(6),
        device_id: input.deviceId,
        device_label: deviceLabel,
        status: "pending",
        expires_at: new Date(now.getTime() + ACCESS_REQUEST_TTL_MS).toISOString(),
        created_at: now.toISOString(),
        resolved_at: null,
      };

      await db.insert(guestAccessRequests).values({
        id: request.id,
        submissionId: request.submission_id,
        guestId: request.guest_id,
        guestName: request.guest_name,
        requestCode: request.request_code,
        deviceId: request.device_id,
        deviceLabel: request.device_label,
        status: request.status,
        expiresAt: new Date(request.expires_at),
        createdAt: now,
        resolvedAt: null,
      });

      return request;
    } catch (err) {
      console.warn(
        "[amerta/access-requests] PG fallback to local store:",
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  return mutateLocalStore((store) => {
    const list = store.guest_access_requests ?? [];
    const activePending = list.find(
      (r) =>
        r.submission_id === input.submissionId &&
        r.guest_id === input.guestId &&
        r.device_id === input.deviceId &&
        r.status === "pending" &&
        new Date(r.expires_at).getTime() > now.getTime()
    );
    if (activePending) return activePending;

    const existingCodes = new Set(list.map((r) => r.request_code));
    let code = generateAccessRequestCode(6);
    while (existingCodes.has(code)) {
      code = generateAccessRequestCode(6);
    }

    const request: GuestAccessRequest = {
      id: `gar-${crypto.randomUUID()}`,
      submission_id: input.submissionId,
      guest_id: input.guestId,
      guest_name: input.guestName,
      request_code: code,
      device_id: input.deviceId,
      device_label: deviceLabel,
      status: "pending",
      expires_at: new Date(now.getTime() + ACCESS_REQUEST_TTL_MS).toISOString(),
      created_at: now.toISOString(),
      resolved_at: null,
    };

    store.guest_access_requests = [request, ...list].slice(0, 2000);
    return request;
  });
}

export async function getAccessRequestByCode(
  submissionId: string,
  requestCode: string
): Promise<GuestAccessRequest | null> {
  const code = requestCode.trim().toUpperCase();
  if (!code) return null;
  const db = getDb();
  if (db) {
    try {
      const [row] = await db
        .select()
        .from(guestAccessRequests)
        .where(
          and(
            eq(guestAccessRequests.submissionId, submissionId),
            eq(guestAccessRequests.requestCode, code)
          )
        )
        .limit(1);
      if (row) return mapRow(row);
    } catch {
      // Fallback below
    }
  }
  const store = await readLocalStore();
  return (
    (store.guest_access_requests ?? []).find(
      (r) => r.submission_id === submissionId && r.request_code === code
    ) ?? null
  );
}

export async function listAccessRequestsBySubmission(
  submissionId: string
): Promise<GuestAccessRequest[]> {
  const now = Date.now();
  const db = getDb();
  if (db) {
    try {
      const rows = await db
        .select()
        .from(guestAccessRequests)
        .where(eq(guestAccessRequests.submissionId, submissionId))
        .orderBy(desc(guestAccessRequests.createdAt))
        .limit(300);
      return rows.map((row) => {
        const mapped = mapRow(row);
        if (
          mapped.status === "pending" &&
          new Date(mapped.expires_at).getTime() <= now
        ) {
          return { ...mapped, status: "expired" as const };
        }
        return mapped;
      });
    } catch {
      // Fallback below
    }
  }

  const store = await readLocalStore();
  return (store.guest_access_requests ?? [])
    .filter((r) => r.submission_id === submissionId)
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    .map((r) => {
      if (
        r.status === "pending" &&
        new Date(r.expires_at).getTime() <= now
      ) {
        return { ...r, status: "expired" as const };
      }
      return r;
    });
}

export async function resolveAccessRequest(input: {
  submissionId: string;
  requestId: string;
  decision: "approved" | "rejected";
}): Promise<GuestAccessRequest | null> {
  const now = new Date();
  const db = getDb();
  if (db) {
    try {
      const [updated] = await db
        .update(guestAccessRequests)
        .set({
          status: input.decision,
          resolvedAt: now,
        })
        .where(
          and(
            eq(guestAccessRequests.id, input.requestId),
            eq(guestAccessRequests.submissionId, input.submissionId)
          )
        )
        .returning();
      return updated ? mapRow(updated) : null;
    } catch {
      // Fallback below
    }
  }

  return mutateLocalStore((store) => {
    const list = store.guest_access_requests ?? [];
    const idx = list.findIndex(
      (r) => r.id === input.requestId && r.submission_id === input.submissionId
    );
    if (idx < 0) return null;
    const next: GuestAccessRequest = {
      ...list[idx],
      status: input.decision,
      resolved_at: now.toISOString(),
    };
    list[idx] = next;
    store.guest_access_requests = list;
    return next;
  });
}
