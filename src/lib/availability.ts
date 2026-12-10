// Speichern der Arbeitszeiten einer Kalenderwoche.

import type { BookingStatus } from "@/generated/prisma/enums";
import { SLOT_MINUTES, TIME_STEP_MINUTES } from "./config";
import { prisma } from "./db";
import { type DayAvailability, slotsByDay } from "./schedule";
import { type WeekKey, formatDayShort, formatMinutes, weekDays } from "./time";

export type AffectedBooking = {
  id: string;
  name: string;
  slotStart: string;
  status: BookingStatus;
};

export type SaveAvailabilityResult =
  | { ok: true }
  | { ok: false; error: string }
  | { ok: false; needsConfirmation: true; affected: AffectedBooking[] };

/** Prüft die Zeiträume einer Woche. Gibt eine Fehlermeldung oder null zurück. */
export function validateWeek(week: WeekKey, days: DayAvailability[]): string | null {
  const allowed = new Set(weekDays(week));
  const seen = new Set<string>();

  for (const day of days) {
    if (!allowed.has(day.date)) return "Ungültiger Tag für diese Kalenderwoche.";
    if (seen.has(day.date)) return "Ein Tag wurde doppelt übermittelt.";
    seen.add(day.date);

    const label = formatDayShort(day.date);
    const sorted = [...day.windows].sort((a, b) => a.startMin - b.startMin);
    for (const [i, w] of sorted.entries()) {
      const range = `${formatMinutes(w.startMin)}–${formatMinutes(w.endMin)}`;
      if (
        !Number.isInteger(w.startMin) ||
        !Number.isInteger(w.endMin) ||
        w.startMin < 0 ||
        w.endMin > 24 * 60
      ) {
        return `${label}: Ungültige Uhrzeit.`;
      }
      if (w.startMin % TIME_STEP_MINUTES !== 0 || w.endMin % TIME_STEP_MINUTES !== 0) {
        return `${label}: Uhrzeiten bitte im ${TIME_STEP_MINUTES}-Minuten-Raster angeben.`;
      }
      if (w.endMin - w.startMin < SLOT_MINUTES) {
        return `${label}: Die Zeit ${range} ist kürzer als ein Termin (${SLOT_MINUTES} Min.).`;
      }
      const prev = sorted[i - 1];
      if (prev && w.startMin < prev.endMin) {
        return `${label}: Die Zeiten überschneiden sich.`;
      }
    }
  }
  return null;
}

/**
 * Ersetzt die Arbeitszeiten einer Woche. Liegen bestehende Buchungen danach
 * außerhalb der Arbeitszeit, wird ohne `force` nicht gespeichert, sondern eine
 * Warnung mit den betroffenen Terminen zurückgegeben. Mit `force` bleiben diese
 * Buchungen bestehen (sie verschwinden nie stillschweigend) und werden im
 * Kalender als "außerhalb der Arbeitszeit" markiert.
 */
export async function saveWeekAvailability(
  week: WeekKey,
  days: DayAvailability[],
  force: boolean,
): Promise<SaveAvailabilityResult> {
  const error = validateWeek(week, days);
  if (error) return { ok: false, error };

  const dates = weekDays(week);
  const rows = days.flatMap((d) =>
    d.windows.map((w) => ({ date: d.date, startMin: w.startMin, endMin: w.endMin })),
  );
  const newSlots = new Set([...slotsByDay(rows).values()].flat());

  const held = await prisma.booking.findMany({
    where: { heldSlot: { gte: `${dates[0]}T00:00`, lte: `${dates[6]}T23:59` } },
    orderBy: { slotStart: "asc" },
    select: { id: true, name: true, slotStart: true, status: true },
  });
  const affected = held.filter((b) => !newSlots.has(b.slotStart));

  if (affected.length > 0 && !force) {
    return { ok: false, needsConfirmation: true, affected };
  }

  // In einer Transaktion: entweder ist die neue Woche vollständig gespeichert
  // oder die alte bleibt unverändert.
  await prisma.$transaction([
    prisma.availabilityWindow.deleteMany({ where: { date: { in: dates } } }),
    prisma.availabilityWindow.createMany({ data: rows }),
  ]);
  return { ok: true };
}
