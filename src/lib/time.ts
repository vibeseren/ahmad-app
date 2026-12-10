// Datums- und Slot-Hilfsfunktionen (Europe/Berlin, ISO-Kalenderwochen).
//
// Formate:
//   Datum     "2026-11-02"        (DateKey)
//   Slot      "2026-11-02T16:00"  (SlotKey, Beginn in Ortszeit)
//   Woche     "2026-W45"          (WeekKey, ISO-8601)

import { DateTime } from "luxon";
import { SLOT_MINUTES, TIME_ZONE } from "./config";

export type DateKey = string;
export type SlotKey = string;
export type WeekKey = string;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SLOT_RE = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/;
const WEEK_RE = /^(\d{4})-W(\d{2})$/;
const TIME_RE = /^(\d{2}):(\d{2})$/;

function zoned(dt: DateTime): DateTime {
  return dt.setZone(TIME_ZONE).setLocale("de");
}

export function now(): DateTime {
  return zoned(DateTime.now());
}

// ---------- Uhrzeiten ----------

/** "08:30" -> 510 */
export function parseTime(value: string): number | null {
  const m = TIME_RE.exec(value);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 24 || min > 59 || (h === 24 && min !== 0)) return null;
  return h * 60 + min;
}

/** 510 -> "08:30" */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// ---------- Tage ----------

export function isDateKey(value: string): boolean {
  return DATE_RE.test(value) && parseDate(value).isValid;
}

export function parseDate(key: DateKey): DateTime {
  return DateTime.fromISO(key, { zone: TIME_ZONE, locale: "de" });
}

export function toDateKey(dt: DateTime): DateKey {
  return zoned(dt).toFormat("yyyy-MM-dd");
}

/** "Montag, 2. November" */
export function formatDayLong(key: DateKey): string {
  return parseDate(key).toFormat("cccc, d. MMMM");
}

/** "Mo, 02.11." */
export function formatDayShort(key: DateKey): string {
  return parseDate(key).toFormat("ccc, dd.MM.");
}

/** "Heute", "Morgen" oder null */
export function relativeDay(key: DateKey, today: DateKey): string | null {
  if (key === today) return "Heute";
  if (key === toDateKey(parseDate(today).plus({ days: 1 }))) return "Morgen";
  return null;
}

// ---------- Wochen ----------

export function isWeekKey(value: string): boolean {
  const m = WEEK_RE.exec(value);
  if (!m) return false;
  const weekYear = Number(m[1]);
  const weekNumber = Number(m[2]);
  if (weekNumber < 1) return false;
  const probe = DateTime.fromObject({ weekYear, weekNumber: 1, weekday: 1 }, { zone: TIME_ZONE });
  return probe.isValid && weekNumber <= probe.weeksInWeekYear;
}

export function weekKeyOf(dt: DateTime): WeekKey {
  const d = zoned(dt);
  return `${d.weekYear}-W${String(d.weekNumber).padStart(2, "0")}`;
}

export function weekKeyOfDate(key: DateKey): WeekKey {
  return weekKeyOf(parseDate(key));
}

/** Montag der Woche (00:00 Ortszeit). */
export function weekStart(week: WeekKey): DateTime {
  const m = WEEK_RE.exec(week);
  if (!m) throw new Error(`Ungültige Kalenderwoche: ${week}`);
  return DateTime.fromObject(
    { weekYear: Number(m[1]), weekNumber: Number(m[2]), weekday: 1 },
    { zone: TIME_ZONE, locale: "de" },
  );
}

/** Die 7 Tage (Mo–So) einer Woche. */
export function weekDays(week: WeekKey): DateKey[] {
  const monday = weekStart(week);
  return Array.from({ length: 7 }, (_, i) => toDateKey(monday.plus({ days: i })));
}

export function shiftWeek(week: WeekKey, delta: number): WeekKey {
  return weekKeyOf(weekStart(week).plus({ weeks: delta }));
}

/** "KW 45" */
export function formatWeekShort(week: WeekKey): string {
  return `KW ${weekStart(week).weekNumber}`;
}

/** "02.11. – 08.11.2026" */
export function formatWeekRange(week: WeekKey): string {
  const monday = weekStart(week);
  const sunday = monday.plus({ days: 6 });
  return `${monday.toFormat("dd.MM.")} – ${sunday.toFormat("dd.MM.yyyy")}`;
}

/** Gültige Woche aus einem Query-Parameter oder Fallback. */
export function parseWeekParam(value: unknown, fallback: WeekKey): WeekKey {
  return typeof value === "string" && isWeekKey(value) ? value : fallback;
}

// ---------- Slots ----------

export function isSlotKey(value: string): boolean {
  const m = SLOT_RE.exec(value);
  if (!m) return false;
  return isDateKey(m[1]) && parseTime(`${m[2]}:${m[3]}`) !== null;
}

export function makeSlotKey(date: DateKey, minutes: number): SlotKey {
  return `${date}T${formatMinutes(minutes)}`;
}

export function slotDate(slot: SlotKey): DateKey {
  return slot.slice(0, 10);
}

/** "16:00" */
export function slotTime(slot: SlotKey): string {
  return slot.slice(11, 16);
}

/** Minuten ab Mitternacht des Slot-Beginns. */
export function slotMinutes(slot: SlotKey): number {
  return parseTime(slotTime(slot)) ?? 0;
}

export function slotStartTime(slot: SlotKey): DateTime {
  return DateTime.fromISO(slot, { zone: TIME_ZONE, locale: "de" });
}

/** "16:00–17:00" */
export function formatSlotTime(slot: SlotKey): string {
  const start = slotMinutes(slot);
  return `${formatMinutes(start)}–${formatMinutes(start + SLOT_MINUTES)}`;
}

/** "Montag, 2. November 2026, 16:00–17:00 Uhr" */
export function formatSlotLong(slot: SlotKey): string {
  return `${parseDate(slotDate(slot)).toFormat("cccc, d. MMMM yyyy")}, ${formatSlotTime(slot)} Uhr`;
}

/** "Mo, 02.11. · 16:00" */
export function formatSlotShort(slot: SlotKey): string {
  return `${formatDayShort(slotDate(slot))} · ${slotTime(slot)}`;
}

/** Erzeugt die Slots eines Zeitraums, z. B. 08:00–17:00 -> 08:00, 09:00, … 16:00. */
export function slotsForWindow(date: DateKey, startMin: number, endMin: number): SlotKey[] {
  const slots: SlotKey[] = [];
  for (let m = startMin; m + SLOT_MINUTES <= endMin; m += SLOT_MINUTES) {
    slots.push(makeSlotKey(date, m));
  }
  return slots;
}

/** Überschneiden sich zwei Slots (gleicher Tag, überlappende Zeit)? */
export function slotsOverlap(a: SlotKey, b: SlotKey): boolean {
  if (slotDate(a) !== slotDate(b)) return false;
  const am = slotMinutes(a);
  const bm = slotMinutes(b);
  return am < bm + SLOT_MINUTES && bm < am + SLOT_MINUTES;
}
