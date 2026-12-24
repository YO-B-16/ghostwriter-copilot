import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";
import { getEnv } from "@/lib/env";

function createClient(url: string) {
  const client = postgres(url, {
    max: 5,
    idle_timeout: 20,
    // Required for some poolers (PgBouncer / Supabase transaction mode).
    prepare: false,
  });
  return { client, db: drizzle(client, { schema }) };
}

export type Database = ReturnType<typeof createClient>["db"];

const globalForDb = globalThis as unknown as {
  __ghostwriter?: ReturnType<typeof createClient>;
};

export function getDb(): Database {
  if (!globalForDb.__ghostwriter) {
    globalForDb.__ghostwriter = createClient(getEnv().DATABASE_URL);
  }
  return globalForDb.__ghostwriter.db;
}

/** Test/script helper: closes the pooled connection. */
export async function closeDb(): Promise<void> {
  if (globalForDb.__ghostwriter) {
    await globalForDb.__ghostwriter.client.end();
    globalForDb.__ghostwriter = undefined;
  }
}
