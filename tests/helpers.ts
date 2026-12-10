// Richtet pro Testdatei eine frische SQLite-Datenbank ein – mit denselben
// Migrationen wie online – und verbindet die App-Logik damit.

import { rmSync } from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { applyMigrations } from "../scripts/migrate.mjs";

export async function setupTestDatabase(name: string): Promise<void> {
  const file = path.join("migrations", `.test-${name}.db`);
  for (const suffix of ["", "-journal", "-wal", "-shm"]) rmSync(file + suffix, { force: true });

  const url = `file:./${file}`;
  const client = createClient({ url });
  await applyMigrations(client);
  client.close();

  // src/lib/db.ts erzeugt den Prisma-Client beim ersten Zugriff mit dieser URL.
  process.env.TURSO_DATABASE_URL = url;
}
