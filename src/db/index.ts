import "server-only";
import path from "node:path";
import fs from "node:fs";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import * as schema from "./schema";

const url = process.env.DATABASE_URL ?? "file:data/home-care.db";

if (url.startsWith("file:")) {
  const dir = path.dirname(url.slice("file:".length));
  if (dir && dir !== ".") fs.mkdirSync(dir, { recursive: true });
}

const globalForDb = globalThis as unknown as {
  homeCareDb?: ReturnType<typeof drizzle<typeof schema>>;
  homeCareMigrated?: Promise<void>;
};

const client = createClient({
  url,
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

export const db =
  globalForDb.homeCareDb ?? drizzle(client, { schema, casing: "snake_case" });

if (process.env.NODE_ENV !== "production") globalForDb.homeCareDb = db;

/**
 * Applique les migrations une seule fois par processus.
 * À appeler avant toute requête (fait par les fonctions de src/lib/data.ts).
 */
export function ensureDb(): Promise<void> {
  globalForDb.homeCareMigrated ??= (async () => {
    await client.execute("PRAGMA foreign_keys = ON");
    await migrate(db, {
      migrationsFolder: path.join(process.cwd(), "drizzle"),
    });
  })();
  return globalForDb.homeCareMigrated;
}

export { schema };
