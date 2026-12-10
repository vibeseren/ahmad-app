import type { Metadata } from "next";
import { Suspense } from "react";
import { WeekNav } from "@/components/admin";
import { CardSkeleton } from "@/components/Skeleton";
import { requireAdmin } from "@/lib/auth";
import { getBookingsBetween } from "@/lib/bookings";
import { SLOT_MINUTES } from "@/lib/config";
import { getWeekAvailability } from "@/lib/schedule";
import { formatDayShort, formatMinutes, now, parseWeekParam, shiftWeek, slotDate, weekKeyOf } from "@/lib/time";
import { AvailabilityEditor, type EditorDay } from "./AvailabilityEditor";

export const metadata: Metadata = { title: "Arbeitszeiten" };

type Props = PageProps<"/admin/verfuegbarkeit">;

export default function AvailabilityPage({ searchParams }: Props) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Arbeitszeiten</h1>
        <p className="mt-1 text-base text-stone-600">
          Wann arbeitest du? Daraus entstehen automatisch Termine à {SLOT_MINUTES} Minuten.
        </p>
      </div>
      <Suspense fallback={<CardSkeleton />}>
        <Editor searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const toRanges = (windows: { startMin: number; endMin: number }[]) =>
  windows.map((w) => ({ start: formatMinutes(w.startMin), end: formatMinutes(w.endMin) }));

async function Editor({ searchParams }: Pick<Props, "searchParams">) {
  await requireAdmin();
  const { kw } = await searchParams;
  const currentWeek = weekKeyOf(now());
  const week = parseWeekParam(kw, currentWeek);

  const [availability, previous] = await Promise.all([
    getWeekAvailability(week),
    getWeekAvailability(shiftWeek(week, -1)),
  ]);
  const bookings = await getBookingsBetween(availability[0].date, availability[6].date);
  const held = bookings.filter((b) => b.heldSlot !== null);

  const days: EditorDay[] = availability.map((day) => ({
    date: day.date,
    label: formatDayShort(day.date),
    ranges: toRanges(day.windows),
    bookingCount: held.filter((b) => slotDate(b.slotStart) === day.date).length,
  }));

  return (
    <div className="space-y-5">
      <WeekNav week={week} currentWeek={currentWeek} href={(w) => `/admin/verfuegbarkeit?kw=${w}`} />
      <AvailabilityEditor
        key={week}
        week={week}
        initialDays={days}
        previousWeek={previous.map((d) => toRanges(d.windows))}
      />
    </div>
  );
}
