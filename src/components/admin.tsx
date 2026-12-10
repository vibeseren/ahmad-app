import Link from "next/link";
import { confirmAction } from "@/app/admin/actions";
import type { BookingStatus } from "@/generated/prisma/enums";
import type { AdminDay } from "@/lib/schedule";
import {
  type DateKey,
  type SlotKey,
  type WeekKey,
  formatWeekRange,
  formatWeekShort,
  parseDate,
  relativeDay,
  shiftWeek,
  slotTime,
} from "@/lib/time";
import { SubmitButton } from "./client";
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, PlusIcon, XIcon } from "./icons";
import { STATUS_META, StatusBadge, buttonClass } from "./ui";

/** Wochenwechsel: ‹ KW 45 · 02.11. – 08.11.2026 › */
export function WeekNav({
  week,
  currentWeek,
  href,
}: {
  week: WeekKey;
  currentWeek: WeekKey;
  href: (week: WeekKey) => string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Link
        href={href(shiftWeek(week, -1))}
        className={buttonClass("secondary", "", "icon")}
        aria-label="Vorherige Woche"
      >
        <ChevronLeftIcon className="size-6" />
      </Link>
      <div className="min-w-0 flex-1 text-center">
        <p className="text-lg font-semibold">{formatWeekShort(week)}</p>
        <p className="text-sm text-stone-500">{formatWeekRange(week)}</p>
        {week !== currentWeek && (
          <Link href={href(currentWeek)} className="text-sm font-medium text-stone-700 underline">
            zur aktuellen Woche
          </Link>
        )}
      </div>
      <Link
        href={href(shiftWeek(week, 1))}
        className={buttonClass("secondary", "", "icon")}
        aria-label="Nächste Woche"
      >
        <ChevronRightIcon className="size-6" />
      </Link>
    </div>
  );
}

/** Grüner Haken + rotes X als große Buttons. */
export function RequestActions({ id, back }: { id: string; back: string }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <form action={confirmAction}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="zurueck" value={back} />
        <SubmitButton variant="success" size="lg" className="w-full" title="Termin bestätigen">
          <CheckIcon className="size-6" />
          Bestätigen
        </SubmitButton>
      </form>
      <Link
        href={`/admin/buchung/${id}/vorschlag`}
        className={buttonClass("danger", "w-full", "lg")}
        title="Anderen freien Termin vorschlagen"
      >
        <XIcon className="size-6" />
        Verschieben
      </Link>
    </div>
  );
}

/** Kompakte Variante für Listenzeilen: nur Symbole. */
function RequestIconActions({ id, back, name }: { id: string; back: string; name: string }) {
  return (
    <div className="flex shrink-0 gap-2">
      <form action={confirmAction}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="zurueck" value={back} />
        <SubmitButton variant="success" size="icon" aria-label={`Termin von ${name} bestätigen`}>
          <CheckIcon className="size-6" />
        </SubmitButton>
      </form>
      <Link
        href={`/admin/buchung/${id}/vorschlag`}
        className={buttonClass("danger", "", "icon")}
        aria-label={`Termin von ${name} verschieben`}
      >
        <XIcon className="size-6" />
      </Link>
    </div>
  );
}

/** Zeile einer Buchung: Uhrzeit, Name, Status – bei Anfragen mit ✓ / ✗. */
export function BookingRow({
  booking,
  slot,
  back,
  past = false,
  note,
}: {
  booking: { id: string; name: string; status: BookingStatus };
  slot: SlotKey;
  back: string;
  past?: boolean;
  note?: string;
}) {
  const meta = STATUS_META[booking.status];
  return (
    <li
      className={`flex items-center gap-3 px-3 py-3 ${past || booking.status === "CANCELLED" ? "opacity-60" : ""}`}
    >
      <Link href={`/admin/buchung/${booking.id}`} className="flex min-w-0 flex-1 items-center gap-3">
        <span className={`h-12 w-1.5 shrink-0 rounded-full ${meta.dot}`} aria-hidden="true" />
        <span className="w-14 shrink-0 text-lg font-semibold tabular-nums">{slotTime(slot)}</span>
        <span className="min-w-0">
          <span className="block truncate text-lg font-medium">{booking.name}</span>
          <StatusBadge status={booking.status} />
          {note && <span className="mt-0.5 block text-sm text-rose-700">{note}</span>}
        </span>
      </Link>
      {booking.status === "REQUESTED" && !past && (
        <RequestIconActions id={booking.id} back={back} name={booking.name} />
      )}
    </li>
  );
}

/** Tage der Woche als Tabs (Mo–So), mit Punkt bei offenen Anfragen. */
export function DayTabs({
  days,
  selected,
  today,
  href,
}: {
  days: AdminDay[];
  selected: DateKey;
  today: DateKey;
  href: (date: DateKey) => string;
}) {
  return (
    <nav aria-label="Tag wählen">
      <ul className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const date = parseDate(day.date);
          const active = day.date === selected;
          const booked = day.slots.filter((s) => s.booking).length;
          const hasRequest = day.slots.some((s) => s.booking?.status === "REQUESTED");
          const closed = day.slots.length === 0;
          return (
            <li key={day.date}>
              <Link
                href={href(day.date)}
                scroll={false}
                aria-current={active ? "true" : undefined}
                aria-label={`${date.toFormat("cccc, d. MMMM")}${booked ? `, ${booked} Termine` : ""}`}
                className={`relative flex h-16 flex-col items-center justify-center rounded-2xl border text-center ${
                  active
                    ? "border-stone-900 bg-stone-900 text-white"
                    : closed
                      ? "border-transparent bg-stone-100 text-stone-400"
                      : "border-stone-200 bg-white text-stone-900"
                } ${day.date === today && !active ? "ring-2 ring-stone-900/30" : ""}`}
              >
                <span className="text-[11px] font-semibold uppercase">{date.toFormat("ccc")}</span>
                <span className="text-lg leading-tight font-bold tabular-nums">{date.toFormat("d")}</span>
                <span
                  className={`h-3 text-[11px] leading-none tabular-nums ${active ? "text-stone-300" : "text-stone-500"}`}
                >
                  {closed ? "–" : booked > 0 ? booked : ""}
                </span>
                {hasRequest && (
                  <span className="absolute top-1 right-1 size-2.5 rounded-full bg-amber-400 ring-2 ring-white" />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Alle Uhrzeiten eines Tages untereinander: frei, angefragt, bestätigt, Vorschlag. */
export function DaySchedule({ day, today, back }: { day: AdminDay; today: DateKey; back: string }) {
  if (day.slots.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-stone-300 bg-white px-5 py-8 text-center text-base text-stone-500">
        <p>An diesem Tag sind keine Arbeitszeiten eingetragen.</p>
        <Link href="/admin/verfuegbarkeit" className="mt-2 inline-block font-semibold text-stone-800 underline">
          Arbeitszeiten eintragen
        </Link>
      </div>
    );
  }

  return (
    <div>
      {relativeDay(day.date, today) && (
        <p className="mb-2 text-sm font-semibold text-stone-500 uppercase">{relativeDay(day.date, today)}</p>
      )}
      <ul className="divide-y divide-stone-100 overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
        {day.slots.map((s) => {
          if (s.booking) {
            return (
              <BookingRow
                key={s.slot}
                booking={s.booking}
                slot={s.slot}
                back={back}
                past={s.past}
                note={s.outsideAvailability ? "außerhalb der Arbeitszeit" : undefined}
              />
            );
          }
          if (s.past || s.blocked) {
            return (
              <li key={s.slot} className="flex items-center gap-3 px-3 py-3 text-stone-400">
                <span className="h-12 w-1.5 shrink-0" aria-hidden="true" />
                <span className="w-14 shrink-0 text-lg tabular-nums">{slotTime(s.slot)}</span>
                <span className="text-base">{s.blocked ? "überschneidet sich" : "vorbei"}</span>
              </li>
            );
          }
          return (
            <li key={s.slot}>
              <Link
                href={`/admin/buchung/neu?termin=${s.slot}`}
                prefetch={false}
                className="flex items-center gap-3 px-3 py-3 active:bg-stone-50"
              >
                <span className="h-12 w-1.5 shrink-0 rounded-full bg-stone-200" aria-hidden="true" />
                <span className="w-14 shrink-0 text-lg tabular-nums text-stone-600">{slotTime(s.slot)}</span>
                <span className="text-base text-emerald-700">Frei</span>
                <span className="ml-auto flex items-center gap-1 text-base font-medium text-stone-700">
                  <PlusIcon className="size-5" /> Eintragen
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
