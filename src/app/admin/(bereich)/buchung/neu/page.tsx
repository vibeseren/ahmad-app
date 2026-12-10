import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CardSkeleton } from "@/components/Skeleton";
import { Alert, Card, buttonClass } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { BOOKING_ERROR_MESSAGES } from "@/lib/bookings";
import { checkSlot } from "@/lib/schedule";
import { formatSlotLong, isSlotKey, now, slotDate, weekKeyOfDate } from "@/lib/time";
import { NewBookingForm } from "./NewBookingForm";

export const metadata: Metadata = { title: "Termin eintragen" };

export default function NewBookingPage({ searchParams }: PageProps<"/admin/buchung/neu">) {
  return (
    <Suspense fallback={<CardSkeleton />}>
      <NewBooking searchParams={searchParams} />
    </Suspense>
  );
}

async function NewBooking({ searchParams }: Pick<PageProps<"/admin/buchung/neu">, "searchParams">) {
  await requireAdmin();
  const { termin } = await searchParams;
  if (typeof termin !== "string" || !isSlotKey(termin)) {
    return <Alert tone="error" title={BOOKING_ERROR_MESSAGES.INVALID_SLOT} />;
  }

  const backHref = `/admin?kw=${weekKeyOfDate(slotDate(termin))}&tag=${slotDate(termin)}`;
  const check = await checkSlot(termin, now(), { leadMinutes: 0 });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Termin eintragen</h1>
        <p className="mt-1 text-lg text-stone-700">{formatSlotLong(termin)}</p>
        <p className="mt-1 text-base text-stone-500">
          Z. B. wenn jemand anruft. Der Termin ist sofort bestätigt.
        </p>
      </div>
      {check === "OK" ? (
        <Card className="p-5">
          <NewBookingForm slot={termin} backHref={backHref} />
        </Card>
      ) : (
        <>
          <Alert tone="error" title={BOOKING_ERROR_MESSAGES[check]} />
          <Link href={backHref} className={buttonClass("secondary", "w-full", "lg")}>
            Zurück zum Kalender
          </Link>
        </>
      )}
    </div>
  );
}
