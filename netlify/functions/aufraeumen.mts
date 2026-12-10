// Geplante Funktion: löscht einmal pro Woche alte Daten (siehe src/lib/retention.ts).
// Im Netlify-Dashboard unter "Functions" sichtbar, dort auch manuell startbar.

import { createClient } from "@libsql/client/web";
import { deleteOldData } from "../../src/lib/retention";

export default async function aufraeumen() {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) return new Response("TURSO_DATABASE_URL fehlt", { status: 500 });

  const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  try {
    const result = await deleteOldData(client);
    console.log(
      `Aufgeräumt: ${result.bookings} Buchungen, ${result.windows} Arbeitszeiten vor ${result.cutoff}`,
    );
    return Response.json(result);
  } finally {
    client.close();
  }
}

export const config = { schedule: "@weekly" };
