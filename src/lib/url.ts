import "server-only";
import { headers } from "next/headers";

/**
 * Öffentliche Adresse der App (für Kundenlinks und QR-Code). Wird automatisch
 * erkannt; nur bei einer eigenen Domain APP_URL setzen.
 */
export async function getBaseUrl(): Promise<string> {
  const configured = process.env.APP_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}
