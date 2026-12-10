import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cancelBookingAction } from "@/app/admin/actions";
import { RequestActions } from "@/components/admin";
import { ConfirmSubmit, CopyLink, FlashNotice, ShareLink } from "@/components/client";
import { ChevronLeftIcon, MailIcon, PhoneIcon } from "@/components/icons";
import { CardSkeleton } from "@/components/Skeleton";
import { Alert, Card, StatusBadge, buttonClass } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { getBookingById } from "@/lib/bookings";
import { readNotice } from "@/lib/notice";
import { formatSlotLong, formatSlotShort, now, slotDate, slotStartTime, weekKeyOfDate } from "@/lib/time";
import { getBaseUrl } from "@/lib/url";

export const metadata: Metadata = { title: "Termin" };

type Props = PageProps<"/admin/buchung/[id]">;

export default function BookingDetailPage(props: Props) {
  return (
    <Suspense fallback={<CardSkeleton />}>
      <BookingDetail {...props} />
    </Suspense>
  );
}

async function BookingDetail({ params, searchParams }: Props) {
  await requireAdmin();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const booking = await getBookingById(id);
  if (!booking) notFound();

  const notice = readNotice(query);
  const self = `/admin/buchung/${booking.id}`;
  const date = slotDate(booking.slotStart);
  const calendarHref = `/admin?kw=${weekKeyOfDate(date)}&tag=${date}`;
  const customerUrl = `${await getBaseUrl()}/termin/${booking.token}`;
  const isPast = slotStartTime(booking.slotStart) < now();
  const active = booking.status !== "CANCELLED";
  const canMove = ["CONFIRMED", "PROPOSED"].includes(booking.status) && !isPast;

  return (
    <div className="space-y-5">
      <Link href={calendarHref} className="inline-flex items-center gap-1 text-base text-stone-600">
        <ChevronLeftIcon className="size-5" /> Zum Kalender
      </Link>

      {notice && <FlashNotice tone={notice.tone} text={notice.text} />}

      <Card className="space-y-5 p-5">
        <div className="space-y-2">
          <StatusBadge status={booking.status} />
          <h1 className="text-2xl font-bold">{booking.name}</h1>
          <p className="text-lg text-stone-700">{formatSlotLong(booking.slotStart)}</p>
        </div>

        {booking.status === "PROPOSED" && (
          <Alert tone="info" title="Wartet auf Antwort des Kunden">
            {booking.originalSlotStart && (
              <>Gewünscht war: {formatSlotShort(booking.originalSlotStart)} Uhr. </>
            )}
            Der neue Termin ist für den Kunden reserviert.
          </Alert>
        )}
        {booking.status === "DECLINED" && (
          <Alert tone="warning" title="Kunde hat den Vorschlag abgelehnt">
            Der Kunde sucht sich über seinen Link einen neuen Termin aus.
          </Alert>
        )}
        {booking.status === "CANCELLED" && (
          <Alert
            tone="info"
            title={booking.cancelledBy === "CUSTOMER" ? "Vom Kunden abgesagt" : "Von dir abgesagt"}
          />
        )}

        {(booking.phone || booking.email) && (
          <div className="grid gap-2">
            {booking.phone && (
              <a
                href={`tel:${booking.phone.replace(/[^\d+]/g, "")}`}
                className={buttonClass("secondary", "w-full justify-start")}
              >
                <PhoneIcon className="size-5" /> {booking.phone}
              </a>
            )}
            {booking.email && (
              <a href={`mailto:${booking.email}`} className={buttonClass("secondary", "w-full justify-start")}>
                <MailIcon className="size-5" /> <span className="truncate">{booking.email}</span>
              </a>
            )}
          </div>
        )}

        {booking.status === "REQUESTED" && !isPast && <RequestActions id={booking.id} back={self} />}

        {canMove && (
          <Link href={`${self}/vorschlag`} className={buttonClass("secondary", "w-full", "lg")}>
            Termin verschieben
          </Link>
        )}
      </Card>

      {active && (
        <Card className="space-y-3 p-5">
          <h2 className="text-lg font-semibold">Link für den Kunden</h2>
          <p className="text-base text-stone-600">
            Darüber sieht der Kunde, ob sein Termin bestätigt ist. Es gibt keine automatischen
            Nachrichten – schick ihm den Link z. B. per WhatsApp.
          </p>
          <div className="grid gap-2">
            <ShareLink url={customerUrl} text={`Hallo ${booking.name}, hier ist dein Termin:`} label="Per WhatsApp & Co. senden" />
            <CopyLink url={customerUrl} />
          </div>
        </Card>
      )}

      {active && (
        <form action={cancelBookingAction}>
          <input type="hidden" name="id" value={booking.id} />
          <input type="hidden" name="zurueck" value={self} />
          <ConfirmSubmit
            label="Termin absagen"
            confirmLabel="Ja, absagen"
            question={`Termin von ${booking.name} wirklich absagen? Die Uhrzeit wird wieder frei.`}
            className="w-full"
          />
        </form>
      )}
    </div>
  );
}
