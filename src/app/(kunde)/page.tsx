import { connection } from "next/server";
import { Suspense } from "react";
import { DayPicker } from "@/components/DayPicker";
import { DayPickerSkeleton } from "@/components/Skeleton";
import { SLOT_MINUTES } from "@/lib/config";
import { getPublicSchedule, pickDay } from "@/lib/schedule";
import { now, toDateKey } from "@/lib/time";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Termin buchen</h1>
        <p className="mt-1 text-lg text-stone-600">Haarschnitt · {SLOT_MINUTES} Minuten</p>
      </div>
      <Suspense fallback={<DayPickerSkeleton />}>
        <Booking searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Booking({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  await connection();
  const { tag } = await searchParams;
  const current = now();
  const days = await getPublicSchedule(current);
  const selected = pickDay(days, tag);

  return (
    <DayPicker
      days={days}
      selected={selected}
      today={toDateKey(current)}
      dayHref={(date) => `/?tag=${date}`}
      slotHref={(slot) => `/buchen?termin=${slot}`}
    />
  );
}
