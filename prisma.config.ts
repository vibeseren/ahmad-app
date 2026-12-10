import { defineConfig } from "prisma/config";

// Nur für `prisma generate` und `prisma migrate diff` (npm run db:new-migration).
// Migrationen liegen als SQL-Dateien in migrations/ (angewendet von scripts/migrate.mjs).
export default defineConfig({
  schema: "prisma/schema.prisma",
  // Wird von `migrate diff` nur für den Datenbanktyp benötigt, nicht angelegt.
  datasource: { url: "file:./prisma/diff-only.db" },
});
