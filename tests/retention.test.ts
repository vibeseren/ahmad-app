import assert from "node:assert/strict";
import { test } from "node:test";
import { createClient } from "@libsql/client";
import { deleteOldData } from "../src/lib/retention";
import { setupTestDatabase } from "./helpers";

test("alte Buchungen und Arbeitszeiten werden gelöscht, neue bleiben", async () => {
  await setupTestDatabase("retention");
  const client = createClient({ url: process.env.TURSO_DATABASE_URL! });
  const insert = (id: string, slot: string) =>
    client.execute({
      sql: `INSERT INTO Booking (id, token, name, status, slotStart, updatedAt)
            VALUES (?, ?, 'Test', 'CONFIRMED', ?, CURRENT_TIMESTAMP)`,
      args: [id, `token-${id}-xxxxxxxxxxxxxxxx`, slot],
    });
  await insert("alt", "2026-01-10T10:00");
  await insert("neu", "2026-10-20T10:00");
  await client.execute(
    "INSERT INTO AvailabilityWindow (id, date, startMin, endMin) VALUES ('w1', '2026-01-10', 480, 1020), ('w2', '2026-10-20', 480, 1020)",
  );

  const result = await deleteOldData(client, new Date("2026-10-28T12:00:00Z"), 90);
  assert.deepEqual(result, { cutoff: "2026-07-30", bookings: 1, windows: 1 });

  const left = await client.execute("SELECT id FROM Booking");
  assert.deepEqual(left.rows.map((r) => r.id), ["neu"]);
  client.close();
});
