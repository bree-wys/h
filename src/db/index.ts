import "server-only";
import path from "node:path";
import fs from "node:fs";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import * as schema from "./schema";

/**
 * Local : fichier SQLite dans data/.
 * Production : base Turso (DATABASE_URL / DATABASE_AUTH_TOKEN, ou les variables
 * TURSO_* créées automatiquement par l'intégration Turso de Vercel).
 */
const url =
  process.env.DATABASE_URL || process.env.TURSO_DATABASE_URL || "file:data/home-care.db";
const authToken = process.env.DATABASE_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN || undefined;

if (url.startsWith("file:")) {
  const dir = path.dirname(url.slice("file:".length));
  if (dir && dir !== ".") fs.mkdirSync(/*turbopackIgnore: true*/ dir, { recursive: true });
}

const globalForDb = globalThis as unknown as {
  homeCareDb?: ReturnType<typeof drizzle<typeof schema>>;
  homeCareMigrated?: Promise<void>;
};

const client = createClient({ url, authToken });

export const db =
  globalForDb.homeCareDb ?? drizzle(client, { schema, casing: "snake_case" });

if (process.env.NODE_ENV !== "production") globalForDb.homeCareDb = db;

/**
 * Applique les migrations une seule fois par processus (développement local).
 * Sur Vercel, elles sont appliquées pendant le build (scripts/migrate.mjs).
 */
export function ensureDb(): Promise<void> {
  globalForDb.homeCareMigrated ??= (async () => {
    if (process.env.VERCEL) return;
    await migrate(db, {
      migrationsFolder: path.join(/*turbopackIgnore: true*/ process.cwd(), "drizzle"),
    });
  })();
  return globalForDb.homeCareMigrated;
}

export { schema };
