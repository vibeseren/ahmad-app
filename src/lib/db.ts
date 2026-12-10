import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "@/generated/prisma/client";

// Datenbank: lokal eine SQLite-Datei, online Turso (libsql://…).
// Der Client wird erst beim ersten Zugriff erzeugt, damit Tests und Skripte
// vorher TURSO_DATABASE_URL setzen können.
function createClient() {
  const adapter = new PrismaLibSql({
    url: process.env.TURSO_DATABASE_URL ?? "file:./prisma/dev.db",
    authToken: process.env.TURSO_AUTH_TOKEN,
  });
  return new PrismaClient({ adapter });
}

// Eine Instanz pro Prozess (übersteht auch Hot Reloads in der Entwicklung).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function client(): PrismaClient {
  return (globalForPrisma.prisma ??= createClient());
}

/** Datenbankzugriff, z. B. `prisma.booking.findMany(…)`. */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const instance = client();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
