import assert from "node:assert/strict";
import { test } from "node:test";
import { validateWeek } from "../src/lib/availability";
import {
  formatSlotLong,
  formatWeekRange,
  isSlotKey,
  isWeekKey,
  relativeDay,
  shiftWeek,
  slotsForWindow,
  slotsOverlap,
  weekDays,
  weekKeyOfDate,
} from "../src/lib/time";

test("08:00–17:00 ergibt 9 Ein-Stunden-Slots", () => {
  const slots = slotsForWindow("2026-11-02", 8 * 60, 17 * 60);
  assert.equal(slots.length, 9);
  assert.equal(slots[0], "2026-11-02T08:00");
  assert.equal(slots[8], "2026-11-02T16:00");
});

test("angebrochene Stunde am Ende ergibt keinen Slot", () => {
  assert.deepEqual(slotsForWindow("2026-11-02", 8 * 60 + 30, 10 * 60 + 15), [
    "2026-11-02T08:30",
  ]);
});

test("ISO-Kalenderwochen", () => {
  assert.equal(weekKeyOfDate("2026-11-02"), "2026-W45");
  assert.equal(weekKeyOfDate("2027-01-01"), "2026-W53"); // 2026 hat 53 Wochen
  assert.equal(weekKeyOfDate("2025-12-29"), "2026-W01");
  assert.ok(isWeekKey("2026-W53"));
  assert.ok(!isWeekKey("2025-W53"));
  assert.ok(!isWeekKey("2026-W00"));
  assert.deepEqual(weekDays("2026-W45"), [
    "2026-11-02",
    "2026-11-03",
    "2026-11-04",
    "2026-11-05",
    "2026-11-06",
    "2026-11-07",
    "2026-11-08",
  ]);
  assert.equal(shiftWeek("2026-W53", 1), "2027-W01");
  assert.equal(formatWeekRange("2026-W45"), "02.11. – 08.11.2026");
});

test("deutsches Datumsformat und Heute/Morgen", () => {
  assert.equal(formatSlotLong("2026-11-02T16:00"), "Montag, 2. November 2026, 16:00–17:00 Uhr");
  assert.equal(relativeDay("2026-11-02", "2026-11-02"), "Heute");
  assert.equal(relativeDay("2026-11-03", "2026-11-02"), "Morgen");
  assert.equal(relativeDay("2026-11-04", "2026-11-02"), null);
});

test("Slot-Schlüssel und Überschneidungen", () => {
  assert.ok(isSlotKey("2026-11-02T16:00"));
  assert.ok(!isSlotKey("2026-11-02T25:00"));
  assert.ok(!isSlotKey("2026-02-30T10:00"));
  assert.ok(slotsOverlap("2026-11-02T16:00", "2026-11-02T16:30"));
  assert.ok(!slotsOverlap("2026-11-02T16:00", "2026-11-02T17:00"));
  assert.ok(!slotsOverlap("2026-11-02T16:00", "2026-11-03T16:00"));
});

test("Arbeitszeiten werden geprüft", () => {
  const ok = validateWeek("2026-W45", [
    {
      date: "2026-11-02",
      windows: [
        { startMin: 8 * 60, endMin: 12 * 60 },
        { startMin: 13 * 60, endMin: 17 * 60 },
      ],
    },
  ]);
  assert.equal(ok, null);

  const overlap = validateWeek("2026-W45", [
    {
      date: "2026-11-02",
      windows: [
        { startMin: 8 * 60, endMin: 12 * 60 },
        { startMin: 11 * 60, endMin: 17 * 60 },
      ],
    },
  ]);
  assert.match(overlap ?? "", /überschneiden/);

  const wrongWeek = validateWeek("2026-W45", [{ date: "2026-11-09", windows: [] }]);
  assert.match(wrongWeek ?? "", /Ungültiger Tag/);

  const tooShort = validateWeek("2026-W45", [
    { date: "2026-11-02", windows: [{ startMin: 8 * 60, endMin: 8 * 60 + 30 }] },
  ]);
  assert.match(tooShort ?? "", /kürzer als ein Termin/);
});
