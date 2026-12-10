// Testdaten für die LOKALE Entwicklung: eine Kalenderwoche Mo–Fr 08:00–17:00
// und zwei Beispielbuchungen in der lokalen Datenbank (prisma/dev.db).
//
//   npm run db:seed                 -> nächste Kalenderwoche
//   SEED_KW=2026-W45 npm run db:seed -> bestimmte Kalenderwoche

import { prisma } from "../src/lib/db";
import { isWeekKey, makeSlotKey, now, shiftWeek, weekDays, weekKeyOf } from "../src/lib/time";

async function main() {
  if (process.env.TURSO_DATABASE_URL?.startsWith("libsql:")) {
    throw new Error("Testdaten nur lokal anlegen – nicht in der Online-Datenbank!");
  }

  try {
    const week =
      process.env.SEED_KW && isWeekKey(process.env.SEED_KW)
        ? process.env.SEED_KW
        : shiftWeek(weekKeyOf(now()), 1);
    const days = weekDays(week);

    await prisma.availabilityWindow.deleteMany({ where: { date: { in: days } } });
    await prisma.availabilityWindow.createMany({
      data: days.slice(0, 5).map((date) => ({ date, startMin: 8 * 60, endMin: 17 * 60 })),
    });

    await prisma.booking.deleteMany({
      where: { slotStart: { gte: `${days[0]}T00:00`, lte: `${days[6]}T23:59` } },
    });
    const monday16 = makeSlotKey(days[0], 16 * 60);
    const tuesday10 = makeSlotKey(days[1], 10 * 60);
    await prisma.booking.create({
      data: {
        token: "beispiel-max-mustermann-anfrage",
        name: "Max Mustermann",
        phone: "0170 1234567",
        status: "REQUESTED",
        slotStart: monday16,
        heldSlot: monday16,
      },
    });
    await prisma.booking.create({
      data: {
        token: "beispiel-lisa-beispiel-bestaetigt",
        name: "Lisa Beispiel",
        status: "CONFIRMED",
        slotStart: tuesday10,
        heldSlot: tuesday10,
      },
    });

    console.log(`✔ Arbeitszeiten ${week} (Mo–Fr 08:00–17:00) angelegt.`);
    console.log(`✔ Anfrage: Max Mustermann, ${monday16}`);
    console.log(`✔ Bestätigt: Lisa Beispiel, ${tuesday10}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
