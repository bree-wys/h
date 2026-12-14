// Applique les migrations de drizzle/ à la base de données.
// Lancé automatiquement avant chaque build (voir package.json).
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import fs from "node:fs";
import path from "node:path";

const url =
  process.env.DATABASE_URL || process.env.TURSO_DATABASE_URL || "file:data/home-care.db";
const authToken = process.env.DATABASE_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN || undefined;

if (process.env.VERCEL && url.startsWith("file:")) {
  console.error(
    "✗ Aucune base Turso configurée. Ajoutez DATABASE_URL et DATABASE_AUTH_TOKEN dans Vercel.",
  );
  process.exit(1);
}
if (url.startsWith("file:")) {
  fs.mkdirSync(path.dirname(url.slice("file:".length)), { recursive: true });
}

const db = drizzle(createClient({ url, authToken }));
await migrate(db, { migrationsFolder: "drizzle" });
console.log(`✓ Migrations appliquées (${url.startsWith("file:") ? "base locale" : "Turso"})`);
