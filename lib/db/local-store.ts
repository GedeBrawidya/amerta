import fs from "node:fs/promises";
import path from "node:path";
import { getPgClient } from "./client";
import type {
  AdminLogItem,
  ClientSubmission,
  FaqItem,
  PortfolioItem,
  Product,
  ReviewItem,
  SiteSettings,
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
}

const STORE_FILE_PATH = process.env.VERCEL
  ? "/tmp/amerta-store.json"
  : path.join(process.cwd(), "data", "amerta-store.json");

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
  };
}

function normalizeStore(parsed: Partial<LocalStoreData>): LocalStoreData {
  return {
    settings: parsed.settings ?? structuredClone(DEFAULT_SITE_SETTINGS),
    products: parsed.products ?? structuredClone(DEFAULT_PRODUCTS),
    reviews: parsed.reviews ?? structuredClone(DEFAULT_REVIEWS),
    faqs: parsed.faqs ?? structuredClone(DEFAULT_FAQS),
    logs: parsed.logs ?? structuredClone(DEFAULT_LOGS),
    analytics: parsed.analytics ?? [],
    client_submissions: parsed.client_submissions ?? [],
    portfolios: parsed.portfolios ?? [],
  };
}

declare global {
  var __amertaKvEnsurePromise: Promise<void> | undefined;
}

async function ensureKvTable() {
  const pg = getPgClient();
  if (!pg) return;
  if (!globalThis.__amertaKvEnsurePromise) {
    globalThis.__amertaKvEnsurePromise = pg
      .unsafe(
        `CREATE TABLE IF NOT EXISTS amerta_kv (
          key TEXT PRIMARY KEY,
          value JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )`
      )
      .then(() => undefined)
      .catch((err) => {
        globalThis.__amertaKvEnsurePromise = undefined;
        throw err;
      });
  }
  return globalThis.__amertaKvEnsurePromise;
}

let writeLock: Promise<void> = Promise.resolve();

export async function readLocalStore(): Promise<LocalStoreData> {
  const pg = getPgClient();
  if (pg) {
    try {
      await ensureKvTable();
      const rows = await pg<{ value: Partial<LocalStoreData> }[]>`
        SELECT value FROM amerta_kv WHERE key = 'amerta_store' LIMIT 1
      `;
      if (rows[0]?.value) {
        return normalizeStore(rows[0].value);
      }
      const initial = createInitialStore();
      await writeLocalStore(initial).catch(() => {});
      return initial;
    } catch {
      // fallback to file store if PG query fails
    }
  }

  try {
    const raw = await fs.readFile(STORE_FILE_PATH, "utf8");
    return normalizeStore(JSON.parse(raw) as Partial<LocalStoreData>);
  } catch {
    const initial = createInitialStore();
    await writeLocalStore(initial).catch(() => {});
    return initial;
  }
}

async function writeLocalStoreUnlocked(data: LocalStoreData): Promise<void> {
  const pg = getPgClient();
  if (pg) {
    await ensureKvTable();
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
  let result!: T;
  const run = writeLock.then(async () => {
    const current = await readLocalStore();
    result = await updater(current);
    await writeLocalStoreUnlocked(current);
  });
  writeLock = run.catch(() => {});
  await run;
  return result;
}
