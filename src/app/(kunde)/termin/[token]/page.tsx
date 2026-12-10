import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ConfirmSubmit, CopyLink, FlashNotice, ShareLink, SubmitButton } from "@/components/client";
import { DayPicker } from "@/components/DayPicker";
import { CalendarIcon, CheckIcon, ClockIcon } from "@/components/icons";
import { CustomerPage } from "@/components/ShopHeader";
import { CardSkeleton } from "@/components/Skeleton";
import { Alert, Card, SelectionBar, buttonClass } from "@/components/ui";
import { BOOKING_ERROR_MESSAGES, getBookingByToken } from "@/lib/bookings";
import { BOOKING_LEAD_MINUTES } from "@/lib/config";
import { readNotice } from "@/lib/notice";
import { checkSlot, getPublicSchedule, pickDay } from "@/lib/schedule";
import {
  type SlotKey,
  formatDayLong,
  formatSlotShort,
  formatSlotTime,
  isSlotKey,
  now,
  slotDate,
  slotStartTime,
  toDateKey,
} from "@/lib/time";
import { getBaseUrl } from "@/lib/url";
import { acceptAction, cancelAction, declineAction, rebookAction } from "../../actions";

export const metadata: Metadata = {
  title: "Dein Termin",
  robots: { index: false, follow: false },
};

type Props = PageProps<"/termin/[token]">;

export default function BookingStatusPage({ params, searchParams }: Props) {
  return (
    <CustomerPage>
      <Suspense fallback={<CardSkeleton />}>
        <BookingStatus params={params} searchParams={searchParams} />
      </Suspense>
    </CustomerPage>
  );
}

const HEADLINES = {
  REQUESTED: {
    title: "Anfrage gesendet",
    text: "Wir bestätigen deinen Termin so schnell wie möglich. Schau einfach später wieder hier vorbei.",
    tone: "bg-gold/15 text-amber-50",
  },
  CONFIRMED: {
    title: "Termin bestätigt",
    text: "Dein Termin steht fest. Wir freuen uns auf dich!",
    tone: "bg-emerald-400/15 text-emerald-50",
  },
  PROPOSED: {
    title: "Neuer Terminvorschlag",
    text: "Deine Wunschzeit passt leider nicht. Wir haben dir einen anderen Termin reserviert.",
    tone: "bg-sky-400/15 text-sky-50",
  },
  DECLINED: {
    title: "Bitte wähle einen neuen Termin",
    text: "Such dir unten einfach eine freie Uhrzeit aus.",
    tone: "bg-violet-400/15 text-violet-50",
  },
  CANCELLED: {
    title: "Termin abgesagt",
    text: "Dieser Termin findet nicht statt. Du kannst jederzeit einen neuen Termin buchen.",
    tone: "bg-raised text-muted",
  },
} as const;

async function BookingStatus({ params, searchParams }: Props) {
  await connection();
  const [{ token }, query] = await Promise.all([params, searchParams]);
  const booking = await getBookingByToken(token);
  if (!booking) notFound();

  const current = now();
  const notice = readNotice(query);
  const isPast = slotStartTime(booking.slotStart) < current;
  const headline = HEADLINES[booking.status];
  const personalUrl = `${await getBaseUrl()}/termin/${booking.token}`;
  const statusPath = `/termin/${booking.token}`;
  const canCancel = booking.status !== "CANCELLED" && !isPast;

  return (
    <div className="space-y-5">
      {notice && <FlashNotice tone={notice.tone} text={notice.text} />}

      <Card className="overflow-hidden">
        <div className={`px-5 py-5 ${headline.tone}`}>
          <h1 className="text-2xl font-bold">
            {isPast && booking.status === "CONFIRMED" ? "Termin vorbei" : headline.title}
          </h1>
          {!isPast && <p className="mt-1 text-base">{headline.text}</p>}
        </div>

        <div className="space-y-4 p-5">
          {booking.status === "PROPOSED" && booking.originalSlotStart && (
            <p className="text-base text-muted">
              Deine Wunschzeit:{" "}
              <span className="line-through">{formatSlotShort(booking.originalSlotStart)} Uhr</span>
            </p>
          )}

          {booking.status !== "DECLINED" && (
            <SlotInfo
              slot={booking.slotStart}
              label={booking.status === "PROPOSED" ? "Unser Vorschlag" : "Dein Termin"}
              muted={booking.status === "CANCELLED"}
            />
          )}

          <p className="text-base text-muted">
            Name: <span className="font-medium text-ink">{booking.name}</span>
          </p>

          {booking.status === "PROPOSED" && !isPast && (
            <div className="space-y-2">
              <form action={acceptAction.bind(null, booking.token)}>
                <SubmitButton variant="success" size="lg" className="w-full" pendingText="Bitte warten …">
                  <CheckIcon className="size-5" /> Passt, Termin annehmen
                </SubmitButton>
              </form>
              <form action={declineAction.bind(null, booking.token)}>
                <SubmitButton
                  variant="dangerOutline"
                  size="lg"
                  className="w-full"
                  pendingText="Bitte warten …"
                >
                  Passt nicht, neu wählen
                </SubmitButton>
              </form>
            </div>
          )}

          {booking.status === "CANCELLED" && (
            <Link href="/" className={buttonClass("primary", "w-full", "lg")}>
              Neuen Termin buchen
            </Link>
          )}
        </div>
      </Card>

      {booking.status === "DECLINED" && (
        <Suspense>
          <ChooseNewSlot token={booking.token} query={query} statusPath={statusPath} />
        </Suspense>
      )}

      {booking.status !== "CANCELLED" && !isPast && (
        <Card className="space-y-3 p-5">
          <h2 className="text-lg font-semibold">Diese Seite merken</h2>
          <p className="text-base text-muted">
            Über diesen Link siehst du jederzeit, ob dein Termin bestätigt ist. Leg ihn am besten
            als Lesezeichen an oder schick ihn dir selbst.
          </p>
          <div className="grid gap-2">
            <ShareLink url={personalUrl} text="Mein Friseurtermin" label="Link an mich schicken" />
            <CopyLink url={personalUrl} />
          </div>
        </Card>
      )}

      {canCancel && (
        <form action={cancelAction.bind(null, booking.token)} className="flex justify-center">
          <ConfirmSubmit
            label="Termin absagen"
            confirmLabel="Ja, absagen"
            question="Möchtest du deinen Termin wirklich absagen?"
            variant="ghost"
            className="w-full"
          />
        </form>
      )}
    </div>
  );
}

function SlotInfo({ slot, label, muted }: { slot: SlotKey; label: string; muted?: boolean }) {
  return (
    <div className={`rounded-2xl border border-line p-4 ${muted ? "opacity-60" : ""}`}>
      <p className="text-sm font-semibold tracking-wide text-subtle uppercase">{label}</p>
      <p className="mt-2 flex items-center gap-2.5 text-xl font-semibold">
        <CalendarIcon className="size-5 text-subtle" />
        {formatDayLong(slotDate(slot))}
      </p>
      <p className="mt-1 flex items-center gap-2.5 text-xl font-semibold">
        <ClockIcon className="size-5 text-subtle" />
        {formatSlotTime(slot)} Uhr
      </p>
    </div>
  );
}

/** Nach Ablehnung: freien Termin wählen und neu anfragen. */
async function ChooseNewSlot({
  token,
  query,
  statusPath,
}: {
  token: string;
  query: Record<string, string | string[] | undefined>;
  statusPath: string;
}) {
  const current = now();
  const days = await getPublicSchedule(current);
  const selectedSlot =
    typeof query.termin === "string" && isSlotKey(query.termin) ? query.termin : null;
  const selected = pickDay(days, query.tag ?? (selectedSlot ? slotDate(selectedSlot) : undefined));
  const check = selectedSlot
    ? await checkSlot(selectedSlot, current, { leadMinutes: BOOKING_LEAD_MINUTES })
    : null;

  return (
    <section className="space-y-4">
      {selectedSlot && check && check !== "OK" && (
        <Alert tone="error" title={BOOKING_ERROR_MESSAGES[check]} />
      )}

      <DayPicker
        days={days}
        selected={selected}
        today={toDateKey(current)}
        selectedSlot={selectedSlot}
        dayHref={(date) => `${statusPath}?tag=${date}`}
        slotHref={(slot) => `${statusPath}?tag=${slotDate(slot)}&termin=${slot}`}
      />

      {selectedSlot && check === "OK" && (
        <SelectionBar label={`${formatSlotShort(selectedSlot)} Uhr`}>
          <form action={rebookAction.bind(null, token)}>
            <input type="hidden" name="slot" value={selectedSlot} />
            <SubmitButton size="lg" pendingText="Wird gesendet …">
              Anfragen
            </SubmitButton>
          </form>
        </SelectionBar>
      )}
    </section>
  );
}
