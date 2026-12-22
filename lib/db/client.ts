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
    globalThis.__amertaPgClient = postgres(url, {
      prepare: false,
      max: process.env.VERCEL ? 3 : 10,
      idle_timeout: 20,
      connect_timeout: 10,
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
