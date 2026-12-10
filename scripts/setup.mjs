// Einmalige lokale Einrichtung: npm run setup
// Legt .env.development an (falls nicht vorhanden), erstellt die lokale
// Datenbank prisma/dev.db und füllt sie mit Testdaten.

import { execSync } from "node:child_process";
import { copyFileSync, existsSync } from "node:fs";

if (!existsSync(".env.development")) {
  copyFileSync(".env.example", ".env.development");
  console.log("✔ .env.development angelegt (Admin-Passwort: bitte-aendern)");
}

const run = (cmd) => execSync(cmd, { stdio: "inherit" });
run("npm run db:migrate");
run("npm run db:seed");
console.log("\nFertig! Starten mit: npm run dev");
