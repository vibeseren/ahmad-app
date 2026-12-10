// Neue Datenbank-Migration nach einer Änderung an prisma/schema.prisma:
//   npm run db:new-migration -- kurzer_name
// Vergleicht das Schema mit dem letzten Git-Commit und schreibt das SQL nach
// migrations/NNNN_kurzer_name.sql. Lokal anwenden mit `npm run db:migrate`;
// online geschieht das automatisch beim nächsten Netlify-Build.

import { execFileSync, execSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const name = (process.argv[2] ?? "").toLowerCase().replace(/[^a-z0-9_]+/g, "_");
if (!name) {
  console.error("Bitte einen Namen angeben: npm run db:new-migration -- kurzer_name");
  process.exit(1);
}

const tmp = mkdtempSync(path.join(tmpdir(), "schema-"));
const previous = path.join(tmp, "schema.prisma");
writeFileSync(previous, execSync("git show HEAD:prisma/schema.prisma"));

const numbers = readdirSync("migrations").map((f) => Number.parseInt(f, 10)).filter(Number.isFinite);
const next = String(Math.max(0, ...numbers) + 1).padStart(4, "0");
const file = path.join("migrations", `${next}_${name}.sql`);

execFileSync(
  "npx",
  ["prisma", "migrate", "diff", "--from-schema", previous, "--to-schema", "prisma/schema.prisma", "--script", "-o", file],
  { stdio: "inherit" },
);
rmSync(tmp, { recursive: true });

const sql = readFileSync(file, "utf8").replace(/--.*$/gm, "").trim();
if (!sql) {
  rmSync(file);
  console.log("Keine Änderungen am Schema gefunden – keine Migration angelegt.");
} else {
  console.log(`✔ ${file} angelegt. Bitte prüfen, dann lokal anwenden: npm run db:migrate`);
  console.log("  Online wird sie beim nächsten Netlify-Build automatisch angewendet.");
}
