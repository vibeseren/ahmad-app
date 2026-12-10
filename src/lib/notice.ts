// Kurze Rückmeldungen nach Aktionen, übertragen als Query-Parameter
// (?hinweis=… bzw. ?fehler=…). Funktioniert auch ohne JavaScript.

import { BOOKING_ERROR_MESSAGES, type BookingError } from "./bookings";

export const NOTICES = {
  bestaetigt: "Termin bestätigt.",
  vorgeschlagen: "Neuer Termin vorgeschlagen. Der alte Termin ist wieder frei.",
  abgesagt: "Termin abgesagt. Die Uhrzeit ist wieder frei.",
  eingetragen: "Termin eingetragen.",
  angenommen: "Super, dein Termin ist bestätigt!",
  abgelehnt: "Vorschlag abgelehnt. Bitte wähle unten einen neuen Termin.",
  angefragt: "Deine Anfrage wurde gesendet.",
  storniert: "Dein Termin wurde abgesagt.",
} as const;

export type NoticeKey = keyof typeof NOTICES;

function withParam(path: string, key: string, value: string): string {
  const url = new URL(path, "http://intern");
  url.searchParams.delete("hinweis");
  url.searchParams.delete("fehler");
  url.searchParams.set(key, value);
  return url.pathname + url.search;
}

export function withNotice(path: string, notice: NoticeKey): string {
  return withParam(path, "hinweis", notice);
}

export function withError(path: string, error: BookingError): string {
  return withParam(path, "fehler", error);
}

export function readNotice(params: Record<string, string | string[] | undefined>) {
  const notice = params.hinweis;
  const error = params.fehler;
  if (typeof error === "string" && error in BOOKING_ERROR_MESSAGES) {
    return { tone: "error" as const, text: BOOKING_ERROR_MESSAGES[error as BookingError] };
  }
  if (typeof notice === "string" && notice in NOTICES) {
    return { tone: "success" as const, text: NOTICES[notice as NoticeKey] };
  }
  return null;
}

/** Nur interne Admin-Pfade als Rücksprungziel zulassen (kein Open Redirect). */
export function safeAdminPath(value: unknown, fallback = "/admin"): string {
  if (typeof value !== "string" || !value.startsWith("/admin") || value.startsWith("//")) {
    return fallback;
  }
  const url = new URL(value, "http://intern");
  return url.host === "intern" ? url.pathname + url.search : fallback;
}
