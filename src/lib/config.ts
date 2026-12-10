// Zentrale Einstellungen der App. Nach einer Änderung neu veröffentlichen
// (auf GitHub pushen – Netlify baut automatisch).

/** Name, der in der App und auf dem QR-Aushang angezeigt wird. */
export const SHOP_NAME = "Friseur Eren";

/**
 * Links zu Impressum und Datenschutzerklärung (in Deutschland Pflicht für
 * geschäftliche Websites). Leer lassen, solange es keine gibt.
 */
export const IMPRESSUM_URL = "";
export const DATENSCHUTZ_URL = "";

/** Dauer eines Termins (Haarschnitt) in Minuten. */
export const SLOT_MINUTES = 60;

/** Wie viele Minuten vor Terminbeginn Kunden spätestens buchen können. */
export const BOOKING_LEAD_MINUTES = 60;

/** Wie viele Wochen im Voraus Kunden Termine sehen. */
export const WEEKS_AHEAD = 12;

/**
 * Max. Terminanfragen pro IP-Adresse und Stunde (Schutz gegen Spam).
 * Nicht zu niedrig wählen: Mobilfunkkunden teilen sich oft eine IP.
 */
export const BOOKING_LIMIT_PER_HOUR = 10;

/** Nach wie vielen Tagen alte Buchungen automatisch gelöscht werden (DSGVO). */
export const DATA_RETENTION_DAYS = 90;

/** Raster für Uhrzeiten bei den Arbeitszeiten (Minuten). */
export const TIME_STEP_MINUTES = 15;

/** Zeitzone des Salons. */
export const TIME_ZONE = "Europe/Berlin";
