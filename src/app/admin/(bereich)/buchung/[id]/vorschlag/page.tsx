import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { proposeAction } from "@/app/admin/actions";
import { FlashNotice, SubmitButton } from "@/components/client";
import { DayPicker } from "@/components/DayPicker";
import { ChevronLeftIcon } from "@/components/icons";
import { DayPickerSkeleton } from "@/components/Skeleton";
import { Alert, Card, SelectionBar } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { BOOKING_ERROR_MESSAGES, getBookingById } from "@/lib/bookings";
import { readNotice } from "@/lib/notice";
import { checkSlot, getFreeSchedule, pickDay } from "@/lib/schedule";
import { formatSlotShort, isSlotKey, now, slotDate, toDateKey } from "@/lib/time";

export const metadata: Metadata = { title: "Termin verschieben" };

type Props = PageProps<"/admin/buchung/[id]/vorschlag">;

export default function ProposePage(props: Props) {
  return (
    <Suspense fallback={<DayPickerSkeleton />}>
      <Propose {...props} />
    </Suspense>
  );
}

async function Propose({ params, searchParams }: Props) {
  await requireAdmin();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const booking = await getBookingById(id);
  if (!booking) notFound();

  const detailHref = `/admin/buchung/${booking.id}`;
  const back = (
    <Link href={detailHref} className="inline-flex items-center gap-1 text-base text-stone-600">
      <ChevronLeftIcon className="size-5" /> Zurück
    </Link>
  );

  if (!["REQUESTED", "CONFIRMED", "PROPOSED"].includes(booking.status)) {
    return (
      <div className="space-y-4">
        {back}
        <Alert tone="warning" title="Dieser Termin kann nicht verschoben werden." />
      </div>
    );
  }

  const current = now();
  const notice = readNotice(query);
  const days = await getFreeSchedule(current);
  const selectedSlot =
    typeof query.termin === "string" && isSlotKey(query.termin) && query.termin !== booking.slotStart
      ? query.termin
      : null;
  const selected = pickDay(
    days,
    query.tag ?? (selectedSlot ? slotDate(selectedSlot) : slotDate(booking.slotStart)),
  );
  const check = selectedSlot
    ? await checkSlot(selectedSlot, current, { leadMinutes: 0, ignoreBookingId: booking.id })
    : null;
  const self = `${detailHref}/vorschlag`;

  return (
    <div className="space-y-5">
      {back}
      <div>
        <h1 className="text-2xl font-bold">Anderen Termin vorschlagen</h1>
        <p className="mt-1 text-base text-stone-600">
          Tippe auf eine freie Uhrzeit. Der Kunde sieht den Vorschlag über seinen Link und kann ihn
          annehmen oder ablehnen.
        </p>
      </div>

      <Card className="p-4">
        <p className="text-lg font-semibold">{booking.name}</p>
        <p className="text-base text-stone-600">Bisher: {formatSlotShort(booking.slotStart)} Uhr</p>
      </Card>

      {notice && <FlashNotice tone={notice.tone} text={notice.text} />}
      {check && check !== "OK" && <Alert tone="error" title={BOOKING_ERROR_MESSAGES[check]} />}

      <DayPicker
        days={days}
        selected={selected}
        today={toDateKey(current)}
        selectedSlot={selectedSlot}
        currentSlot={booking.slotStart}
        numbered={false}
        dayHref={(date) => `${self}?tag=${date}`}
        slotHref={(slot) => `${self}?tag=${slotDate(slot)}&termin=${slot}`}
      />

      {selectedSlot && check === "OK" && (
        <SelectionBar caption="Neuer Termin" label={`${formatSlotShort(selectedSlot)} Uhr`}>
          <form action={proposeAction}>
            <input type="hidden" name="id" value={booking.id} />
            <input type="hidden" name="slot" value={selectedSlot} />
            <SubmitButton size="lg" pendingText="Wird gesendet …">
              Vorschlagen
            </SubmitButton>
          </form>
        </SelectionBar>
      )}
    </div>
  );
}
