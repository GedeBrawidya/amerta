import fs from "node:fs/promises";
import path from "node:path";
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

const STORE_FILE_PATH = path.join(process.cwd(), "data", "amerta-store.json");

function createInitialStore(): LocalStoreData {
  return {
    settings: structuredClone(DEFAULT_SITE_SETTINGS),
    products: structuredClone(DEFAULT_PRODUCTS),
    reviews: structuredClone(DEFAULT_REVIEWS),
    faqs: structuredClone(DEFAULT_FAQS),
    logs: structuredClone(DEFAULT_LOGS),
    analytics: [],
    client_submissions: [],
  };
}

let writeLock: Promise<void> = Promise.resolve();

export async function readLocalStore(): Promise<LocalStoreData> {
  try {
    const raw = await fs.readFile(STORE_FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    return {
      settings: parsed.settings ?? structuredClone(DEFAULT_SITE_SETTINGS),
      products: parsed.products ?? structuredClone(DEFAULT_PRODUCTS),
      reviews: parsed.reviews ?? structuredClone(DEFAULT_REVIEWS),
      faqs: parsed.faqs ?? structuredClone(DEFAULT_FAQS),
      logs: parsed.logs ?? structuredClone(DEFAULT_LOGS),
      analytics: parsed.analytics ?? [],
      client_submissions: parsed.client_submissions ?? [],
    };
  } catch {
    const initial = createInitialStore();
    await writeLocalStore(initial).catch(() => {});
    return initial;
  }
}

export async function writeLocalStore(data: LocalStoreData): Promise<void> {
  writeLock = writeLock.then(async () => {
    await fs.mkdir(path.dirname(STORE_FILE_PATH), { recursive: true });
    await fs.writeFile(STORE_FILE_PATH, JSON.stringify(data, null, 2), "utf8");
  });
  return writeLock;
}

export async function mutateLocalStore<T>(
  updater: (store: LocalStoreData) => T | Promise<T>
): Promise<T> {
  const current = await readLocalStore();
  const result = await updater(current);
  await writeLocalStore(current);
  return result;
}
