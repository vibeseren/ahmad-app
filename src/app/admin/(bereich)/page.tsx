import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookingRow, DaySchedule, DayTabs, RequestActions, WeekNav } from "@/components/admin";
import { FlashNotice } from "@/components/client";
import { PhoneIcon } from "@/components/icons";
import { CardSkeleton } from "@/components/Skeleton";
import { Card, SectionTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { getBookingsBetween, getOpenRequests } from "@/lib/bookings";
import { readNotice } from "@/lib/notice";
import { type AdminDay, getAdminWeek, getUpcomingAvailabilityWeeks } from "@/lib/schedule";
import {
  type DateKey,
  type WeekKey,
  formatDayLong,
  formatSlotShort,
  now,
  parseWeekParam,
  slotDate,
  slotStartTime,
  toDateKey,
  weekDays,
  weekKeyOf,
} from "@/lib/time";

export const metadata: Metadata = { title: "Termine" };

type Props = PageProps<"/admin">;

export default function AdminHomePage({ searchParams }: Props) {
  return (
    <Suspense fallback={<CardSkeleton />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}

/** Ausgewählter Tag: aus der URL, sonst heute bzw. der nächste Tag mit Terminen. */
function pickAdminDay(days: AdminDay[], requested: unknown, today: DateKey): DateKey {
  if (typeof requested === "string" && days.some((d) => d.date === requested)) return requested;
  return (
    days.find((d) => d.date >= today && d.slots.length > 0)?.date ??
    days.find((d) => d.slots.length > 0)?.date ??
    days.find((d) => d.date === today)?.date ??
    days[0].date
  );
}

async function Overview({ searchParams }: Pick<Props, "searchParams">) {
  await requireAdmin();
  const query = await searchParams;
  const current = now();
  const today = toDateKey(current);
  const currentWeek = weekKeyOf(current);
  // Ohne Auswahl: diese bzw. nächste Woche mit eingetragenen Arbeitszeiten.
  const upcoming = await getUpcomingAvailabilityWeeks(current);
  const week = parseWeekParam(query.kw, upcoming[0] ?? currentWeek);
  const view = query.ansicht === "liste" ? "liste" : "tag";
  const notice = readNotice(query);

  const [requests, days] = await Promise.all([getOpenRequests(today), getAdminWeek(week, current)]);
  const day = pickAdminDay(days, query.tag, today);

  const viewParam = view === "liste" ? "&ansicht=liste" : "";
  const back = `/admin?kw=${week}&tag=${day}${viewParam}`;

  return (
    <div className="space-y-7">
      {notice && <FlashNotice tone={notice.tone} text={notice.text} />}

      <section>
        <SectionTitle hint={requests.length > 0 ? `${requests.length} offen` : undefined}>
          Neue Anfragen
        </SectionTitle>
        {requests.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-stone-300 bg-white px-4 py-5 text-center text-base text-stone-500">
            Keine neuen Anfragen.
          </p>
        ) : (
          <ul className="space-y-3">
            {requests.map((b) => (
              <li key={b.id}>
                <Card className="space-y-3 border-amber-300 p-4">
                  <Link href={`/admin/buchung/${b.id}`} className="block">
                    <span className="block truncate text-xl font-semibold">{b.name}</span>
                    <span className="block text-lg text-stone-700">{formatSlotShort(b.slotStart)} Uhr</span>
                  </Link>
                  {b.phone && (
                    <a
                      href={`tel:${b.phone.replace(/[^\d+]/g, "")}`}
                      className="inline-flex items-center gap-2 text-base font-medium text-stone-700"
                    >
                      <PhoneIcon className="size-5" /> {b.phone}
                    </a>
                  )}
                  <RequestActions id={b.id} back={back} />
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4">
        <SectionTitle>Kalender</SectionTitle>
        <WeekNav week={week} currentWeek={currentWeek} href={(w: WeekKey) => `/admin?kw=${w}${viewParam}`} />

        <div className="grid grid-cols-2 rounded-2xl bg-stone-200/70 p-1 text-base font-medium" role="tablist">
          {(["tag", "liste"] as const).map((v) => (
            <Link
              key={v}
              href={`/admin?kw=${week}&tag=${day}${v === "liste" ? "&ansicht=liste" : ""}`}
              scroll={false}
              role="tab"
              aria-selected={view === v}
              className={`rounded-xl py-2.5 text-center ${view === v ? "bg-white shadow-sm" : "text-stone-600"}`}
            >
              {v === "tag" ? "Tag" : "Ganze Woche"}
            </Link>
          ))}
        </div>

        {view === "tag" ? (
          <>
            <DayTabs days={days} selected={day} today={today} href={(d) => `/admin?kw=${week}&tag=${d}`} />
            <h3 className="text-lg font-semibold">{formatDayLong(day)}</h3>
            <DaySchedule day={days.find((d) => d.date === day) ?? days[0]} today={today} back={back} />
          </>
        ) : (
          <BookingList week={week} back={back} />
        )}
      </section>
    </div>
  );
}

/** Alle Buchungen der Woche (inkl. abgesagter), nach Tagen gruppiert. */
async function BookingList({ week, back }: { week: WeekKey; back: string }) {
  const days = weekDays(week);
  const bookings = await getBookingsBetween(days[0], days[6]);
  const current = now();

  if (bookings.length === 0) {
    return (
      <p className="rounded-3xl border border-dashed border-stone-300 bg-white px-4 py-8 text-center text-base text-stone-500">
        Keine Termine in dieser Woche.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {days
        .map((date) => ({ date, items: bookings.filter((b) => slotDate(b.slotStart) === date) }))
        .filter((d) => d.items.length > 0)
        .map((d) => (
          <div key={d.date}>
            <h3 className="mb-2 text-base font-semibold text-stone-600">{formatDayLong(d.date)}</h3>
            <ul className="divide-y divide-stone-100 overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
              {d.items.map((b) => (
                <BookingRow
                  key={b.id}
                  booking={b}
                  slot={b.slotStart}
                  back={back}
                  past={slotStartTime(b.slotStart) < current}
                />
              ))}
            </ul>
          </div>
        ))}
    </div>
  );
}
