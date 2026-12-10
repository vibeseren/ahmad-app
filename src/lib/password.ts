// Passwortprüfung für den Admin-Zugang.
//
// Empfohlen: ADMIN_PASSWORD_HASH (erzeugen mit `npm run hash-password`).
// Alternativ: ADMIN_PASSWORD im Klartext.

import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const KEY_LENGTH = 64;

/** Erzeugt einen Hash im Format "scrypt:<salt>:<hash>" (hex). */
export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEY_LENGTH);
  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
}

function verifyHash(password: string, stored: string): boolean {
  const [scheme, saltHex, hashHex] = stored.split(":");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(password, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}

function safeEqual(a: string, b: string): boolean {
  // Vergleich über Hashes gleicher Länge, damit die Laufzeit nichts verrät.
  const salt = "vergleich";
  return timingSafeEqual(scryptSync(a, salt, 32), scryptSync(b, salt, 32));
}

export function isPasswordConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD_HASH || process.env.ADMIN_PASSWORD);
}

export function verifyPassword(password: string): boolean {
  const hash = process.env.ADMIN_PASSWORD_HASH;
  if (hash) return verifyHash(password, hash);
  const plain = process.env.ADMIN_PASSWORD;
  if (plain) return safeEqual(password, plain);
  return false;
}
