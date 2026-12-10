import { connection } from "next/server";
import { Suspense } from "react";
import { DayPicker } from "@/components/DayPicker";
import { CustomerPage } from "@/components/ShopHeader";
import { DayPickerSkeleton } from "@/components/Skeleton";
import { getPublicSchedule, pickDay } from "@/lib/schedule";
import { now, toDateKey } from "@/lib/time";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <CustomerPage hero>
      <Suspense fallback={<DayPickerSkeleton />}>
        <Booking searchParams={searchParams} />
      </Suspense>
    </CustomerPage>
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
