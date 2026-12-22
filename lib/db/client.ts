import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type DrizzleInstance = ReturnType<typeof drizzle<typeof schema>>;

declare global {
  var __amertaPgClient: ReturnType<typeof postgres> | undefined;
  var __amertaDrizzle: DrizzleInstance | undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getPgClient(): ReturnType<typeof postgres> | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;

  if (!globalThis.__amertaPgClient) {
    const isLocal = url.includes("localhost") || url.includes("127.0.0.1");
    globalThis.__amertaPgClient = postgres(url, {
      prepare: false,
      fetch_types: false,
      max_pipeline: 1,
      ssl: isLocal ? false : "require",
      max: process.env.VERCEL ? 2 : 10,
      idle_timeout: 5,
      connect_timeout: 4,
      query_timeout: 5,
      queue_timeout: 4,
      cancel_timeout: 2,
      max_lifetime: 60,
      onnotice: false,
    });
  }
  return globalThis.__amertaPgClient;
}

export function getDb(): DrizzleInstance | null {
  const pg = getPgClient();
  if (!pg) return null;

  if (!globalThis.__amertaDrizzle) {
    globalThis.__amertaDrizzle = drizzle(pg, {
      schema,
    });
  }

  return globalThis.__amertaDrizzle;
}
