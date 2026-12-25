import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import type { ClientGuestItem } from "@/lib/types";

interface DemoSyncEvent {
  guest: ClientGuestItem;
  seq: number;
  eventId: string;
  at: string;
}

interface DemoSyncBucket {
  nextSeq: number;
  events: DemoSyncEvent[];
}

const MAX_EVENTS = 60;
const MAX_DEMO_BUCKETS = 200;

const g = globalThis as unknown as {
  __elveDemoSyncBuckets?: Map<string, DemoSyncBucket>;
};

function sanitizeBucketKey(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) || "demo-dashboard-pro";
}

function getBucket(rawToken: string): DemoSyncBucket {
  if (!g.__elveDemoSyncBuckets) {
    g.__elveDemoSyncBuckets = new Map<string, DemoSyncBucket>();
  }
  const token = sanitizeBucketKey(rawToken);
  let bucket = g.__elveDemoSyncBuckets.get(token);
  if (!bucket) {
    if (g.__elveDemoSyncBuckets.size >= MAX_DEMO_BUCKETS) {
      const oldestKey = g.__elveDemoSyncBuckets.keys().next().value;
      if (oldestKey) g.__elveDemoSyncBuckets.delete(oldestKey);
    }
    bucket = { nextSeq: 1, events: [] };
    g.__elveDemoSyncBuckets.set(token, bucket);
  }
  return bucket;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token") || "demo-dashboard-pro";
  const sinceRaw = searchParams.get("since");
  const bucket = getBucket(token);

  if (sinceRaw === null) {
    return NextResponse.json(
      { ok: true, latestSeq: bucket.nextSeq - 1, events: [] },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }

  const since = Number.parseInt(sinceRaw, 10) || 0;
  const events = bucket.events.filter((ev) => ev.seq > since);

  return NextResponse.json(
    { ok: true, latestSeq: bucket.nextSeq - 1, events },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(req: Request) {
  const rl = checkRateLimit({
    namespace: "demo-sync",
    identifier: getClientIp(req),
    limit: 60,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many requests" },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as {
      token?: string;
      guest?: ClientGuestItem;
      eventId?: string;
    };
    const token = body.token || "demo-dashboard-pro";
    if (!body.guest || !body.guest.name) {
      return NextResponse.json(
        { ok: false, error: "Invalid guest payload" },
        { status: 400 }
      );
    }

    const bucket = getBucket(token);
    const entry: DemoSyncEvent = {
      guest: {
        ...body.guest,
        name: String(body.guest.name).slice(0, 120),
      },
      seq: bucket.nextSeq++,
      eventId: body.eventId || `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
      at: new Date().toISOString(),
    };
    bucket.events.push(entry);
    if (bucket.events.length > MAX_EVENTS) {
      bucket.events.splice(0, bucket.events.length - MAX_EVENTS);
    }

    return NextResponse.json({ ok: true, event: entry, latestSeq: entry.seq });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Bad request" },
      { status: 400 }
    );
  }
}
