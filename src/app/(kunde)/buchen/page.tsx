import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { CalendarIcon, ClockIcon } from "@/components/icons";
import { CustomerPage } from "@/components/ShopHeader";
import { CardSkeleton } from "@/components/Skeleton";
import { Alert, Card, StepTitle, buttonClass } from "@/components/ui";
import { BOOKING_ERROR_MESSAGES } from "@/lib/bookings";
import { BOOKING_LEAD_MINUTES } from "@/lib/config";
import { checkSlot } from "@/lib/schedule";
import { formatDayLong, formatSlotTime, isSlotKey, now, slotDate } from "@/lib/time";
import { BookingForm } from "./BookingForm";

export const metadata: Metadata = { title: "Termin anfragen" };

export default function BookPage({ searchParams }: PageProps<"/buchen">) {
  return (
    <CustomerPage>
      <Suspense fallback={<CardSkeleton />}>
        <BookingStep searchParams={searchParams} />
      </Suspense>
    </CustomerPage>
  );
}

async function BookingStep({ searchParams }: Pick<PageProps<"/buchen">, "searchParams">) {
  await connection();
  const { termin } = await searchParams;

  if (typeof termin !== "string" || !isSlotKey(termin)) {
    return (
      <div className="space-y-4">
        <Alert tone="error" title={BOOKING_ERROR_MESSAGES.INVALID_SLOT} />
        <Link href="/" className={buttonClass("primary", "w-full", "lg")}>
          Zur Terminübersicht
        </Link>
      </div>
    );
  }

  const backHref = `/?tag=${slotDate(termin)}`;
  const check = await checkSlot(termin, now(), { leadMinutes: BOOKING_LEAD_MINUTES });

  if (check !== "OK") {
    return (
      <div className="space-y-4">
        <Alert tone="error" title={BOOKING_ERROR_MESSAGES[check]} />
        <Link href={backHref} className={buttonClass("primary", "w-full", "lg")}>
          Anderen Termin wählen
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <p className="text-sm font-semibold tracking-wide text-subtle uppercase">Dein Termin</p>
        <p className="mt-2 flex items-center gap-2.5 text-xl font-semibold">
          <CalendarIcon className="size-5 text-subtle" />
          {formatDayLong(slotDate(termin))}
        </p>
        <p className="mt-1 flex items-center gap-2.5 text-xl font-semibold">
          <ClockIcon className="size-5 text-subtle" />
          {formatSlotTime(termin)} Uhr
        </p>
        <Link href={backHref} className="mt-3 inline-block text-base text-muted underline">
          Anderen Termin wählen
        </Link>
      </Card>

      <section>
        <StepTitle step={3}>Deine Angaben</StepTitle>
        <BookingForm slot={termin} backHref={backHref} />
      </section>
    </div>
  );
}
