// Datensparsamkeit (DSGVO): Buchungen und Arbeitszeiten, die länger als
// DATA_RETENTION_DAYS zurückliegen, werden gelöscht. Läuft online automatisch
// einmal pro Woche (netlify/functions/aufraeumen.mts).

import type { Client } from "@libsql/client";
import { DATA_RETENTION_DAYS } from "./config";

export async function deleteOldData(
  client: Client,
  now: Date = new Date(),
  days: number = DATA_RETENTION_DAYS,
) {
  const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const [bookings, windows] = await client.batch(
    [
      { sql: "DELETE FROM Booking WHERE slotStart < ?", args: [cutoff] },
      { sql: "DELETE FROM AvailabilityWindow WHERE date < ?", args: [cutoff] },
    ],
    "write",
  );
  return { cutoff, bookings: bookings.rowsAffected, windows: windows.rowsAffected };
}
