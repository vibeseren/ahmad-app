import assert from "node:assert/strict";
import { before, test } from "node:test";
import { DateTime } from "luxon";
import { saveWeekAvailability } from "../src/lib/availability";
import * as bookings from "../src/lib/bookings";
import { prisma } from "../src/lib/db";
import { getAdminWeek, getPublicSchedule, pickDay } from "../src/lib/schedule";
import { setupTestDatabase } from "./helpers";

const WEEK = "2030-W10"; // Mo 04.03.2030
const MONDAY = "2030-03-04";
const NOW = DateTime.fromISO("2030-03-01T09:00", { zone: "Europe/Berlin" });
const at = (time: string) => `${MONDAY}T${time}`;
const customer = (name: string) => ({ name, phone: null, email: null });

async function publicState(slot: string) {
  const days = await getPublicSchedule(NOW);
  return days.flatMap((d) => d.slots).find((s) => s.slot === slot);
}

before(async () => {
  await setupTestDatabase("bookings");
  const save = await saveWeekAvailability(
    WEEK,
    [{ date: MONDAY, windows: [{ startMin: 8 * 60, endMin: 17 * 60 }] }],
    false,
  );
  assert.deepEqual(save, { ok: true });
});

test("Buchung sperrt den Slot sofort für andere", async () => {
  const first = await bookings.requestBooking(at("16:00"), customer("Max"), NOW);
  assert.ok(first.ok);

  const second = await bookings.requestBooking(at("16:00"), customer("Erika"), NOW);
  assert.deepEqual(second, { ok: false, error: "TAKEN" });

  assert.deepEqual(await publicState(at("16:00")), { slot: at("16:00"), free: false });
});

test("Kundenansicht enthält keine Namen anderer Kunden", async () => {
  const json = JSON.stringify(await getPublicSchedule(NOW));
  assert.ok(!json.includes("Max"));
});

test("Kundenansicht zählt freie Termine pro Tag und wählt den ersten freien Tag", async () => {
  const days = await getPublicSchedule(NOW);
  const monday = days.find((d) => d.date === MONDAY);
  assert.equal(monday?.slots.length, 9);
  assert.equal(monday?.freeCount, 8);
  assert.equal(pickDay(days, undefined)?.date, MONDAY);
  assert.equal(pickDay(days, "1999-01-01")?.date, MONDAY);
});

test("gleichzeitige Anfragen: genau eine Buchung gewinnt", async () => {
  const results = await Promise.all(
    Array.from({ length: 20 }, (_, i) =>
      bookings.requestBooking(at("15:00"), customer(`Kunde ${i}`), NOW),
    ),
  );
  assert.equal(results.filter((r) => r.ok).length, 1);
  assert.ok(results.filter((r) => !r.ok).every((r) => !r.ok && r.error === "TAKEN"));
  assert.equal(await prisma.booking.count({ where: { heldSlot: at("15:00") } }), 1);
});

test("ungültige, nicht verfügbare und vergangene Slots werden abgelehnt", async () => {
  assert.deepEqual(await bookings.requestBooking("quatsch", customer("A"), NOW), {
    ok: false,
    error: "INVALID_SLOT",
  });
  assert.deepEqual(await bookings.requestBooking(at("18:00"), customer("A"), NOW), {
    ok: false,
    error: "NOT_AVAILABLE",
  });
  const later = DateTime.fromISO(`${MONDAY}T09:30`, { zone: "Europe/Berlin" });
  assert.deepEqual(await bookings.requestBooking(at("10:00"), customer("A"), later), {
    ok: false,
    error: "TOO_LATE",
  });
});

test("Bestätigen, Vorschlag, Ablehnen, Neubuchung, Absage", async () => {
  const req = await bookings.requestBooking(at("09:00"), customer("Paula"), NOW);
  assert.ok(req.ok);
  const token = req.value.token;
  const { id } = await prisma.booking.findUniqueOrThrow({ where: { token } });

  // Vorschlag auf belegten Slot ist nicht möglich
  assert.deepEqual(await bookings.proposeSlot(id, at("16:00"), NOW), {
    ok: false,
    error: "TAKEN",
  });

  // Vorschlag 11:00: 09:00 wird frei, 11:00 ist reserviert
  assert.ok((await bookings.proposeSlot(id, at("11:00"), NOW)).ok);
  assert.equal((await publicState(at("09:00")))?.free, true);
  assert.equal((await publicState(at("11:00")))?.free, false);
  const proposed = await prisma.booking.findUniqueOrThrow({ where: { id } });
  assert.equal(proposed.status, "PROPOSED");
  assert.equal(proposed.originalSlotStart, at("09:00"));

  // Bestätigen geht nur bei "Angefragt"
  assert.deepEqual(await bookings.confirmBooking(id), { ok: false, error: "WRONG_STATE" });

  // Kunde lehnt ab -> 11:00 wieder frei, Kunde wählt 12:00
  assert.ok((await bookings.declineProposal(token)).ok);
  assert.equal((await publicState(at("11:00")))?.free, true);
  assert.ok((await bookings.rebook(token, at("12:00"), NOW)).ok);
  assert.equal((await prisma.booking.findUniqueOrThrow({ where: { id } })).status, "REQUESTED");

  // Bestätigen
  assert.ok((await bookings.confirmBooking(id)).ok);
  assert.deepEqual(await bookings.confirmBooking(id), { ok: false, error: "WRONG_STATE" });

  // Kunde sagt ab -> Slot frei
  assert.ok((await bookings.cancelByCustomer(token)).ok);
  assert.equal((await publicState(at("12:00")))?.free, true);
});

test("Vorschlag annehmen bestätigt den Termin", async () => {
  const req = await bookings.requestBooking(at("08:00"), customer("Tom"), NOW);
  assert.ok(req.ok);
  const { id } = await prisma.booking.findUniqueOrThrow({ where: { token: req.value.token } });
  assert.ok((await bookings.proposeSlot(id, at("13:00"), NOW)).ok);
  assert.ok((await bookings.acceptProposal(req.value.token)).ok);
  const booking = await prisma.booking.findUniqueOrThrow({ where: { id } });
  assert.equal(booking.status, "CONFIRMED");
  assert.equal(booking.heldSlot, at("13:00"));
});

test("Vorschlag und Kundenbuchung gleichzeitig auf denselben Slot", async () => {
  const req = await bookings.requestBooking(at("10:00"), customer("Ali"), NOW);
  assert.ok(req.ok);
  const { id } = await prisma.booking.findUniqueOrThrow({ where: { token: req.value.token } });

  const [proposal, other] = await Promise.all([
    bookings.proposeSlot(id, at("14:00"), NOW),
    bookings.requestBooking(at("14:00"), customer("Ben"), NOW),
  ]);
  assert.equal([proposal.ok, other.ok].filter(Boolean).length, 1);
  assert.equal(await prisma.booking.count({ where: { heldSlot: at("14:00") } }), 1);
});

test("Arbeitszeit ändern warnt bei gebuchten Slots, Buchungen bleiben erhalten", async () => {
  const reduced = [{ date: MONDAY, windows: [{ startMin: 8 * 60, endMin: 12 * 60 }] }];

  const warn = await saveWeekAvailability(WEEK, reduced, false);
  assert.ok(!warn.ok && "needsConfirmation" in warn);
  assert.ok(warn.affected.some((b) => b.slotStart === at("16:00")));

  // Ohne Bestätigung wurde nichts geändert
  assert.equal((await publicState(at("15:00")))?.free, false);

  const forced = await saveWeekAvailability(WEEK, reduced, true);
  assert.deepEqual(forced, { ok: true });

  const admin = await getAdminWeek(WEEK, NOW);
  const slot16 = admin[0].slots.find((s) => s.slot === at("16:00"));
  assert.equal(slot16?.booking?.name, "Max");
  assert.equal(slot16?.outsideAvailability, true);

  // Für Kunden nicht mehr buchbar
  assert.equal(await publicState(at("16:00")), undefined);
});

test("Arbeitszeiten erneut speichern ersetzt die Woche vollständig", async () => {
  const week = "2030-W12"; // Mo 18.03.2030
  const day = { date: "2030-03-18", windows: [{ startMin: 9 * 60, endMin: 12 * 60 }] };
  assert.deepEqual(await saveWeekAvailability(week, [day], false), { ok: true });
  const later = [{ ...day, windows: [{ startMin: 14 * 60, endMin: 16 * 60 }] }];
  assert.deepEqual(await saveWeekAvailability(week, later, false), { ok: true });
  const rows = await prisma.availabilityWindow.findMany({ where: { date: "2030-03-18" } });
  assert.deepEqual(rows.map((r) => [r.startMin, r.endMin]), [[14 * 60, 16 * 60]]);
  assert.deepEqual(await saveWeekAvailability(week, [], false), { ok: true });
  assert.equal(await prisma.availabilityWindow.count({ where: { date: "2030-03-18" } }), 0);
});

test("UNIQUE-Index verhindert doppelte Belegung auch ohne App-Prüfung", async () => {
  const attempts = await Promise.allSettled(
    Array.from({ length: 5 }, (_, i) =>
      prisma.booking.create({
        data: {
          token: `direkt-test-token-${i}-xxxxxxxxxx`,
          name: `Direkt ${i}`,
          slotStart: at("08:00"),
          heldSlot: "2030-03-04T07:00",
        },
      }),
    ),
  );
  const rejected = attempts.filter((a) => a.status === "rejected");
  assert.equal(attempts.length - rejected.length, 1);
  for (const r of rejected) {
    assert.equal((r as PromiseRejectedResult).reason.code, "P2002");
  }
});
