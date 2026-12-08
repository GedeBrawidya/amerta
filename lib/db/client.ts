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

export function getDb(): DrizzleInstance | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;

  if (!globalThis.__amertaPgClient) {
    globalThis.__amertaPgClient = postgres(url, {
      prepare: false,
      max: 10,
    });
  }
  if (!globalThis.__amertaDrizzle) {
    globalThis.__amertaDrizzle = drizzle(globalThis.__amertaPgClient, {
      schema,
    });
  }

  return globalThis.__amertaDrizzle;
}
