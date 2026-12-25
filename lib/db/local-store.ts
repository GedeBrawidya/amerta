import fs from "node:fs/promises";
import path from "node:path";
import { getPgClient } from "./client";
import type {
  AdminLogItem,
  ClientSubmission,
  FaqItem,
  GuestAccessRequest,
  InvitationWishItem,
  PortfolioItem,
  Product,
  ReviewItem,
  SiteSettings,
  WaSendJob,
} from "../types";
import {
  DEFAULT_FAQS,
  DEFAULT_LOGS,
  DEFAULT_PRODUCTS,
  DEFAULT_REVIEWS,
  DEFAULT_SITE_SETTINGS,
} from "./seed-data";

export interface LocalStoreData {
  settings: SiteSettings;
  products: Product[];
  reviews: ReviewItem[];
  faqs: FaqItem[];
  logs: AdminLogItem[];
  analytics: {
    id: string;
    event_name: string;
    product_id: string | null;
    product_name: string | null;
    created_at: string;
  }[];
  client_submissions: ClientSubmission[];
  portfolios?: PortfolioItem[];
  guest_access_requests?: GuestAccessRequest[];
  wa_send_jobs?: WaSendJob[];
  invitation_wishes?: InvitationWishItem[];
}

const STORE_FILE_PATH = process.env.VERCEL
  ? "/tmp/amerta-store.json"
  : path.join(process.cwd(), "data", "amerta-store.json");

const g = globalThis as unknown as {
  __amertaKvEnsured?: Promise<void> | null;
};

async function ensurePgKvTable(): Promise<void> {
  const pg = getPgClient();
  if (!pg) return;
  if (!g.__amertaKvEnsured) {
    g.__amertaKvEnsured = pg`
      CREATE TABLE IF NOT EXISTS amerta_kv (
        key TEXT PRIMARY KEY,
        value JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `
      .then(() => undefined)
      .catch((err) => {
        g.__amertaKvEnsured = null;
        throw err;
      });
  }
  await g.__amertaKvEnsured;
}

function createInitialStore(): LocalStoreData {
  return {
    settings: structuredClone(DEFAULT_SITE_SETTINGS),
    products: structuredClone(DEFAULT_PRODUCTS),
    reviews: structuredClone(DEFAULT_REVIEWS),
    faqs: structuredClone(DEFAULT_FAQS),
    logs: structuredClone(DEFAULT_LOGS),
    analytics: [],
    client_submissions: [],
    portfolios: [],
    guest_access_requests: [],
    wa_send_jobs: [],
    invitation_wishes: [],
  };
}

function normalizeStore(parsed: Partial<LocalStoreData>): LocalStoreData {
  return {
    settings: parsed.settings ?? structuredClone(DEFAULT_SITE_SETTINGS),
    products: Array.isArray(parsed.products)
      ? parsed.products
      : structuredClone(DEFAULT_PRODUCTS),
    reviews: Array.isArray(parsed.reviews)
      ? parsed.reviews
      : structuredClone(DEFAULT_REVIEWS),
    faqs: Array.isArray(parsed.faqs)
      ? parsed.faqs
      : structuredClone(DEFAULT_FAQS),
    logs: Array.isArray(parsed.logs)
      ? parsed.logs
      : structuredClone(DEFAULT_LOGS),
    analytics: Array.isArray(parsed.analytics) ? parsed.analytics : [],
    client_submissions: Array.isArray(parsed.client_submissions)
      ? parsed.client_submissions
      : [],
    portfolios: Array.isArray(parsed.portfolios) ? parsed.portfolios : [],
    guest_access_requests: Array.isArray(parsed.guest_access_requests)
      ? parsed.guest_access_requests
      : [],
    wa_send_jobs: Array.isArray(parsed.wa_send_jobs) ? parsed.wa_send_jobs : [],
    invitation_wishes: Array.isArray(parsed.invitation_wishes)
      ? parsed.invitation_wishes
      : [],
  };
}

let writeLock: Promise<void> = Promise.resolve();

export async function readLocalStore(options?: {
  strict?: boolean;
}): Promise<LocalStoreData> {
  const pg = getPgClient();
  let pgFailed = false;
  if (pg) {
    try {
      await ensurePgKvTable();
      const rows = await pg<{ value: Partial<LocalStoreData> | string }[]>`
        SELECT value FROM amerta_kv WHERE key = 'amerta_store' LIMIT 1
      `;
      if (rows[0]?.value) {
        const rawValue =
          typeof rows[0].value === "string"
            ? (JSON.parse(rows[0].value) as Partial<LocalStoreData>)
            : rows[0].value;
        return normalizeStore(rawValue);
      }
      const initial = createInitialStore();
      await writeLocalStoreUnlocked(initial).catch(() => {});
      return initial;
    } catch (err) {
      pgFailed = true;
      console.warn(
        "[amerta/kv] readLocalStore PG failed:",
        err instanceof Error ? err.message : String(err)
      );
      if (options?.strict) {
        throw err;
      }
    }
  }

  try {
    const raw = await fs.readFile(STORE_FILE_PATH, "utf8");
    return normalizeStore(JSON.parse(raw) as Partial<LocalStoreData>);
  } catch {
    const initial = createInitialStore();
    if (!pgFailed) {
      await fs
        .mkdir(path.dirname(STORE_FILE_PATH), { recursive: true })
        .then(() =>
          fs.writeFile(
            STORE_FILE_PATH,
            JSON.stringify(initial, null, 2),
            "utf8"
          )
        )
        .catch(() => {});
    }
    return initial;
  }
}

async function writeLocalStoreUnlocked(data: LocalStoreData): Promise<void> {
  const pg = getPgClient();
  if (pg) {
    await ensurePgKvTable();
    const jsonStr = JSON.stringify(data);
    await pg`
      INSERT INTO amerta_kv (key, value, updated_at)
      VALUES ('amerta_store', ${jsonStr}::jsonb, NOW())
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
    `;
    return;
  }

  await fs.mkdir(path.dirname(STORE_FILE_PATH), { recursive: true });
  await fs.writeFile(STORE_FILE_PATH, JSON.stringify(data, null, 2), "utf8");
}

export async function writeLocalStore(data: LocalStoreData): Promise<void> {
  const run = writeLock.then(() => writeLocalStoreUnlocked(data));
  writeLock = run.catch(() => {});
  return run;
}

export async function mutateLocalStore<T>(
  updater: (store: LocalStoreData) => T | Promise<T>
): Promise<T> {
  const pg = getPgClient();
  if (pg) {
    // Use PostgreSQL row-level transaction lock (`SELECT ... FOR UPDATE`)
    // so concurrent serverless / multi-worker mutations never overwrite each other.
    const run = writeLock.then(async () => {
      await ensurePgKvTable();
      return pg.begin(async (tx) => {
        const sqlTx = tx as unknown as typeof pg;
        const rows = await sqlTx<{ value: Partial<LocalStoreData> | string }[]>`
          SELECT value FROM amerta_kv WHERE key = 'amerta_store' FOR UPDATE
        `;
        const current = rows[0]?.value
          ? normalizeStore(
              typeof rows[0].value === "string"
                ? (JSON.parse(rows[0].value) as Partial<LocalStoreData>)
                : rows[0].value
            )
          : createInitialStore();
        const res = await updater(current);
        const jsonStr = JSON.stringify(current);
        await sqlTx`
          INSERT INTO amerta_kv (key, value, updated_at)
          VALUES ('amerta_store', ${jsonStr}::jsonb, NOW())
          ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
        `;
        return res;
      });
    });
    writeLock = run.then(
      () => undefined,
      () => undefined
    );
    return (await run) as T;
  }

  let result!: T;
  const run = writeLock.then(async () => {
    const current = await readLocalStore({ strict: true });
    result = await updater(current);
    await writeLocalStoreUnlocked(current);
  });
  writeLock = run.catch(() => {});
  await run;
  return result;
}
