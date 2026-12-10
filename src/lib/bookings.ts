// Alle Statusübergänge einer Buchung.
//
//   REQUESTED ──✓──> CONFIRMED
//   REQUESTED ──✗──> PROPOSED ──annehmen──> CONFIRMED
//                         └────ablehnen──> DECLINED ──neuer Slot──> REQUESTED
//   (aktiv)   ──absagen──> CANCELLED
//
// Jeder Übergang ist ein bedingtes UPDATE (WHERE status = …), damit doppelte
// Klicks oder veraltete Seiten keinen inkonsistenten Zustand erzeugen.

import { randomBytes } from "node:crypto";
import type { DateTime } from "luxon";
import type { BookingStatus } from "@/generated/prisma/enums";
import { BOOKING_LEAD_MINUTES } from "./config";
import { prisma } from "./db";
import { checkSlot } from "./schedule";
import { type SlotKey, isSlotKey, now as berlinNow } from "./time";

export type BookingError =
  | "INVALID_SLOT"
  | "NOT_AVAILABLE"
  | "TOO_LATE"
  | "TAKEN"
  | "NOT_FOUND"
  | "WRONG_STATE";

export type Result<T = void> = { ok: true; value: T } | { ok: false; error: BookingError };

export const BOOKING_ERROR_MESSAGES: Record<BookingError, string> = {
  INVALID_SLOT: "Ungültiger Termin. Bitte wähle einen Termin aus der Übersicht.",
  NOT_AVAILABLE: "Dieser Termin ist nicht (mehr) verfügbar. Bitte wähle einen anderen.",
  TOO_LATE: "Dieser Termin ist zu kurzfristig oder bereits vorbei. Bitte wähle einen anderen.",
  TAKEN: "Dieser Termin wurde gerade vergeben, bitte wähle einen anderen.",
  NOT_FOUND: "Diese Buchung wurde nicht gefunden.",
  WRONG_STATE: "Das geht für diese Buchung nicht (mehr). Bitte lade die Seite neu.",
};

export type CustomerData = { name: string; phone?: string | null; email?: string | null };

const ACTIVE_STATUSES: BookingStatus[] = ["REQUESTED", "CONFIRMED", "PROPOSED", "DECLINED"];

function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

function fail(error: BookingError): Result<never> {
  return { ok: false, error };
}

/** Verletzung eines UNIQUE-Index (hier: Slot ist bereits belegt). */
function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

function newToken(): string {
  return randomBytes(24).toString("base64url");
}

async function validateSlot(
  slot: SlotKey,
  now: DateTime,
  leadMinutes: number,
  ignoreBookingId?: string,
): Promise<BookingError | null> {
  if (!isSlotKey(slot)) return "INVALID_SLOT";
  const check = await checkSlot(slot, now, { leadMinutes, ignoreBookingId });
  return check === "OK" ? null : check;
}

// ---------------------------------------------------------------------------
// Kunde
// ---------------------------------------------------------------------------

/** Kunde fragt einen Slot an. Der Slot ist sofort für alle anderen gesperrt. */
export async function requestBooking(
  slot: SlotKey,
  customer: CustomerData,
  now: DateTime = berlinNow(),
): Promise<Result<{ token: string }>> {
  const invalid = await validateSlot(slot, now, BOOKING_LEAD_MINUTES);
  if (invalid) return fail(invalid);

  try {
    const booking = await prisma.booking.create({
      data: {
        token: newToken(),
        name: customer.name,
        phone: customer.phone || null,
        email: customer.email || null,
        status: "REQUESTED",
        slotStart: slot,
        heldSlot: slot,
      },
      select: { token: true },
    });
    return ok({ token: booking.token });
  } catch (error) {
    if (isUniqueViolation(error)) return fail("TAKEN");
    throw error;
  }
}

export async function getBookingByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  return prisma.booking.findUnique({
    where: { token },
    select: {
      token: true,
      name: true,
      status: true,
      slotStart: true,
      originalSlotStart: true,
      cancelledBy: true,
    },
  });
}

/** Kunde nimmt den Terminvorschlag an. */
export async function acceptProposal(token: string): Promise<Result> {
  const { count } = await prisma.booking.updateMany({
    where: { token, status: "PROPOSED" },
    data: { status: "CONFIRMED" },
  });
  return count === 1 ? ok(undefined) : fail("WRONG_STATE");
}

/** Kunde lehnt den Vorschlag ab: Der vorgeschlagene Slot wird wieder frei. */
export async function declineProposal(token: string): Promise<Result> {
  const { count } = await prisma.booking.updateMany({
    where: { token, status: "PROPOSED" },
    data: { status: "DECLINED", heldSlot: null },
  });
  return count === 1 ? ok(undefined) : fail("WRONG_STATE");
}

/** Kunde wählt nach Ablehnung einen neuen Slot (Status wieder "Angefragt"). */
export async function rebook(
  token: string,
  slot: SlotKey,
  now: DateTime = berlinNow(),
): Promise<Result> {
  const invalid = await validateSlot(slot, now, BOOKING_LEAD_MINUTES);
  if (invalid) return fail(invalid);

  try {
    const { count } = await prisma.booking.updateMany({
      where: { token, status: "DECLINED" },
      data: { status: "REQUESTED", slotStart: slot, heldSlot: slot, originalSlotStart: null },
    });
    return count === 1 ? ok(undefined) : fail("WRONG_STATE");
  } catch (error) {
    if (isUniqueViolation(error)) return fail("TAKEN");
    throw error;
  }
}

/** Kunde sagt seinen Termin ab. */
export async function cancelByCustomer(token: string): Promise<Result> {
  const { count } = await prisma.booking.updateMany({
    where: { token, status: { in: ACTIVE_STATUSES } },
    data: { status: "CANCELLED", heldSlot: null, cancelledBy: "CUSTOMER" },
  });
  return count === 1 ? ok(undefined) : fail("WRONG_STATE");
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

/** Termin bestätigen (grüner Haken). */
export async function confirmBooking(id: string): Promise<Result> {
  const { count } = await prisma.booking.updateMany({
    where: { id, status: "REQUESTED" },
    data: { status: "CONFIRMED" },
  });
  return count === 1 ? ok(undefined) : fail("WRONG_STATE");
}

/**
 * Anderen Slot vorschlagen (rotes X). In einem einzigen UPDATE wird der
 * ursprüngliche Slot frei und der neue Slot für den Kunden reserviert.
 */
export async function proposeSlot(
  id: string,
  slot: SlotKey,
  now: DateTime = berlinNow(),
): Promise<Result> {
  const booking = await prisma.booking.findUnique({
    where: { id },
    select: { status: true, slotStart: true, originalSlotStart: true },
  });
  if (!booking) return fail("NOT_FOUND");
  if (!["REQUESTED", "CONFIRMED", "PROPOSED"].includes(booking.status)) {
    return fail("WRONG_STATE");
  }
  if (slot === booking.slotStart) return fail("TAKEN");

  const invalid = await validateSlot(slot, now, 0, id);
  if (invalid) return fail(invalid);

  try {
    const { count } = await prisma.booking.updateMany({
      where: { id, status: booking.status, slotStart: booking.slotStart },
      data: {
        status: "PROPOSED",
        slotStart: slot,
        heldSlot: slot,
        originalSlotStart: booking.originalSlotStart ?? booking.slotStart,
      },
    });
    return count === 1 ? ok(undefined) : fail("WRONG_STATE");
  } catch (error) {
    if (isUniqueViolation(error)) return fail("TAKEN");
    throw error;
  }
}

/** Termin absagen (Admin). Der Slot wird wieder frei. */
export async function cancelByAdmin(id: string): Promise<Result> {
  const { count } = await prisma.booking.updateMany({
    where: { id, status: { in: ACTIVE_STATUSES } },
    data: { status: "CANCELLED", heldSlot: null, cancelledBy: "ADMIN" },
  });
  return count === 1 ? ok(undefined) : fail("WRONG_STATE");
}

/** Termin manuell eintragen (z. B. telefonische Buchung) – direkt bestätigt. */
export async function createBookingAsAdmin(
  slot: SlotKey,
  customer: CustomerData,
  now: DateTime = berlinNow(),
): Promise<Result<{ id: string }>> {
  const invalid = await validateSlot(slot, now, 0);
  if (invalid) return fail(invalid);

  try {
    const booking = await prisma.booking.create({
      data: {
        token: newToken(),
        name: customer.name,
        phone: customer.phone || null,
        email: customer.email || null,
        status: "CONFIRMED",
        slotStart: slot,
        heldSlot: slot,
      },
      select: { id: true },
    });
    return ok({ id: booking.id });
  } catch (error) {
    if (isUniqueViolation(error)) return fail("TAKEN");
    throw error;
  }
}

export async function getBookingById(id: string) {
  return prisma.booking.findUnique({ where: { id } });
}

/** Offene Anfragen (Status "Angefragt"), ab heute. */
export async function getOpenRequests(today: string) {
  return prisma.booking.findMany({
    where: { status: "REQUESTED", slotStart: { gte: `${today}T00:00` } },
    orderBy: { slotStart: "asc" },
  });
}

/** Alle Buchungen eines Zeitraums inkl. abgesagter (für die Liste). */
export async function getBookingsBetween(from: string, to: string) {
  return prisma.booking.findMany({
    where: { slotStart: { gte: `${from}T00:00`, lte: `${to}T23:59` } },
    orderBy: [{ slotStart: "asc" }, { createdAt: "asc" }],
  });
}
