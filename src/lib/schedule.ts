// Lesen von Arbeitszeiten und Slot-Zuständen.
//
// Kundenansicht und Admin-Ansicht haben bewusst getrennte Funktionen:
// Die Kundenansicht bekommt nie Namen oder Kontaktdaten anderer Kunden.

import type { DateTime } from "luxon";
import type { BookingStatus } from "@/generated/prisma/enums";
import { BOOKING_LEAD_MINUTES, WEEKS_AHEAD } from "./config";
import { prisma } from "./db";
import {
  type DateKey,
  type SlotKey,
  type WeekKey,
  slotDate,
  slotStartTime,
  slotsForWindow,
  slotsOverlap,
  toDateKey,
  weekDays,
  weekKeyOfDate,
} from "./time";

export type TimeWindow = { startMin: number; endMin: number };
export type DayAvailability = { date: DateKey; windows: TimeWindow[] };

export async function getWindows(from: DateKey, to: DateKey) {
  return prisma.availabilityWindow.findMany({
    where: { date: { gte: from, lte: to } },
    orderBy: [{ date: "asc" }, { startMin: "asc" }],
    select: { date: true, startMin: true, endMin: true },
  });
}

export async function getWeekAvailability(week: WeekKey): Promise<DayAvailability[]> {
  const days = weekDays(week);
  const windows = await getWindows(days[0], days[6]);
  return days.map((date) => ({
    date,
    windows: windows
      .filter((w) => w.date === date)
      .map(({ startMin, endMin }) => ({ startMin, endMin })),
  }));
}

/** Alle Slots, die sich aus den Zeiträumen ergeben, gruppiert nach Tag. */
export function slotsByDay(windows: { date: DateKey; startMin: number; endMin: number }[]) {
  const map = new Map<DateKey, SlotKey[]>();
  for (const w of windows) {
    const list = map.get(w.date) ?? [];
    list.push(...slotsForWindow(w.date, w.startMin, w.endMin));
    map.set(w.date, list);
  }
  for (const list of map.values()) list.sort();
  return map;
}

/** Buchungen, die im Zeitraum einen Slot belegen. */
async function getHoldingBookings(from: DateKey, to: DateKey) {
  return prisma.booking.findMany({
    where: { heldSlot: { gte: `${from}T00:00`, lte: `${to}T23:59` } },
    orderBy: { slotStart: "asc" },
    select: { id: true, name: true, status: true, slotStart: true },
  });
}

export function isBookableTime(slot: SlotKey, now: DateTime, leadMinutes: number) {
  return slotStartTime(slot) >= now.plus({ minutes: leadMinutes });
}

// ---------------------------------------------------------------------------
// Kundenansicht
// ---------------------------------------------------------------------------

export type PublicSlot = { slot: SlotKey; free: boolean };
export type PublicDay = { date: DateKey; freeCount: number; slots: PublicSlot[] };

/**
 * Alle kommenden Tage mit Terminen (bis WEEKS_AHEAD Wochen), jeweils mit
 * "frei" oder "belegt" – ohne Namen. Eine einzige Datenbank-Rundreise.
 */
export async function getPublicSchedule(
  now: DateTime,
  leadMinutes: number = BOOKING_LEAD_MINUTES,
): Promise<PublicDay[]> {
  const from = toDateKey(now);
  const to = toDateKey(now.plus({ weeks: WEEKS_AHEAD }));
  const [windows, held] = await Promise.all([
    getWindows(from, to),
    prisma.booking.findMany({
      where: { heldSlot: { gte: `${from}T00:00`, lte: `${to}T23:59` } },
      select: { slotStart: true },
    }),
  ]);
  const heldSlots = held.map((b) => b.slotStart);

  const days: PublicDay[] = [];
  for (const [date, all] of [...slotsByDay(windows)].sort(([a], [b]) => a.localeCompare(b))) {
    const slots = all
      .filter((slot) => isBookableTime(slot, now, leadMinutes))
      .map((slot) => ({ slot, free: !heldSlots.some((h) => slotsOverlap(h, slot)) }));
    if (slots.length > 0) {
      days.push({ date, slots, freeCount: slots.filter((s) => s.free).length });
    }
  }
  return days;
}

/** Freie Slots für Vorschläge und manuelle Termine (Admin): ohne Vorlaufzeit. */
export function getFreeSchedule(now: DateTime): Promise<PublicDay[]> {
  return getPublicSchedule(now, 0);
}

/** Ausgewählter Tag: aus der URL, sonst der erste Tag mit freien Terminen. */
export function pickDay(days: PublicDay[], requested: unknown): PublicDay | null {
  if (typeof requested === "string") {
    const match = days.find((d) => d.date === requested);
    if (match) return match;
  }
  return days.find((d) => d.freeCount > 0) ?? days[0] ?? null;
}

// ---------------------------------------------------------------------------
// Admin-Ansicht
// ---------------------------------------------------------------------------

export type AdminSlot = {
  slot: SlotKey;
  past: boolean;
  /** Slot liegt außerhalb der eingetragenen Arbeitszeit (nur bei Buchungen). */
  outsideAvailability: boolean;
  /** Überschneidet sich mit einer Buchung zu anderer Uhrzeit. */
  blocked: boolean;
  booking: { id: string; name: string; status: BookingStatus } | null;
};
export type AdminDay = { date: DateKey; slots: AdminSlot[] };

export async function getAdminWeek(week: WeekKey, now: DateTime): Promise<AdminDay[]> {
  const days = weekDays(week);
  const [windows, bookings] = await Promise.all([
    getWindows(days[0], days[6]),
    getHoldingBookings(days[0], days[6]),
  ]);
  const byDay = slotsByDay(windows);

  return days.map((date) => {
    const available = byDay.get(date) ?? [];
    const dayBookings = bookings.filter((b) => slotDate(b.slotStart) === date);
    const keys = new Set<SlotKey>([...available, ...dayBookings.map((b) => b.slotStart)]);

    const slots = [...keys].sort().map((slot): AdminSlot => {
      const booking = dayBookings.find((b) => b.slotStart === slot) ?? null;
      return {
        slot,
        past: slotStartTime(slot) < now,
        outsideAvailability: !available.includes(slot),
        blocked: !booking && dayBookings.some((b) => slotsOverlap(b.slotStart, slot)),
        booking: booking && { id: booking.id, name: booking.name, status: booking.status },
      };
    });
    return { date, slots };
  });
}

/** Wochen mit eingetragener Arbeitszeit ab heute (Startwoche im Admin). */
export async function getUpcomingAvailabilityWeeks(now: DateTime): Promise<WeekKey[]> {
  const windows = await getWindows(toDateKey(now), toDateKey(now.plus({ weeks: WEEKS_AHEAD * 2 })));
  return [...new Set(windows.map((w) => weekKeyOfDate(w.date)))].sort();
}

/**
 * Prüft, ob ein Slot gebucht werden kann: in der Arbeitszeit, rechtzeitig,
 * und nicht durch eine andere Buchung belegt. (Die endgültige Absicherung gegen
 * gleichzeitige Buchungen erfolgt über den UNIQUE-Index auf Booking.heldSlot.)
 */
export async function checkSlot(
  slot: SlotKey,
  now: DateTime,
  opts: { leadMinutes: number; ignoreBookingId?: string },
): Promise<"OK" | "NOT_AVAILABLE" | "TOO_LATE" | "TAKEN"> {
  const date = slotDate(slot);
  const [windows, held] = await Promise.all([
    getWindows(date, date),
    getHoldingBookings(date, date),
  ]);
  const available = slotsByDay(windows).get(date) ?? [];
  if (!available.includes(slot)) return "NOT_AVAILABLE";
  if (!isBookableTime(slot, now, opts.leadMinutes)) return "TOO_LATE";

  const conflict = held.some(
    (b) => b.id !== opts.ignoreBookingId && slotsOverlap(b.slotStart, slot),
  );
  return conflict ? "TAKEN" : "OK";
}
