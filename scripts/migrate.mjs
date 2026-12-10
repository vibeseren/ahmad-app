// Wendet alle noch nicht ausgeführten SQL-Dateien aus migrations/ an.
//   lokal:  npm run db:migrate        (Datei aus .env.development)
//   online: läuft automatisch bei jedem Netlify-Build (siehe netlify.toml)
// Jede Migration läuft in einer Transaktion und wird in _migrations vermerkt.

import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@libsql/client";

const DIR = "migrations";

/** Wendet ausstehende Migrationen an und gibt ihre Namen zurück. */
export async function applyMigrations(client, dir = DIR) {
  await client.execute(
    "CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)",
  );
  const done = new Set((await client.execute("SELECT name FROM _migrations")).rows.map((r) => r.name));
  const files = readdirSync(dir).filter((f) => /^\d{4}_.+\.sql$/.test(f)).sort();

  const applied = [];
  for (const file of files.filter((f) => !done.has(f))) {
    const tx = await client.transaction("write");
    try {
      await tx.executeMultiple(readFileSync(path.join(dir, file), "utf8"));
      await tx.execute({
        sql: "INSERT INTO _migrations (name, applied_at) VALUES (?, ?)",
        args: [file, new Date().toISOString()],
      });
      await tx.commit();
      applied.push(file);
    } catch (error) {
      await tx.rollback();
      throw new Error(`Migration ${file} fehlgeschlagen: ${error.message}`);
    } finally {
      tx.close();
    }
  }
  return applied;
}

async function main() {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) {
    throw new Error("TURSO_DATABASE_URL fehlt (lokal: npm run setup, online: Netlify-Einstellungen).");
  }
  const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  try {
    const applied = await applyMigrations(client);
    console.log(applied.length ? `✔ Migrationen angewendet: ${applied.join(", ")}` : "✔ Datenbank ist aktuell.");
  } finally {
    client.close();
  }
}

// Nur ausführen, wenn direkt aufgerufen (nicht beim Import in Tests).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
