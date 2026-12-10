import Link from "next/link";
import type { PublicDay } from "@/lib/schedule";
import { type DateKey, type SlotKey, formatDayLong, parseDate, relativeDay, slotTime } from "@/lib/time";
import { ScrollSelectedIntoView } from "./client";
import { StepTitle } from "./ui";

type Props = {
  days: PublicDay[];
  selected: PublicDay | null;
  today: DateKey;
  dayHref: (date: DateKey) => string;
  slotHref: (slot: SlotKey) => string;
  /** Hervorgehobene, bereits gewählte Uhrzeit. */
  selectedSlot?: SlotKey | null;
  /** Bisheriger Termin (wird als "Aktuell" markiert, z. B. beim Verschieben). */
  currentSlot?: SlotKey | null;
  /** Schritt-Nummern anzeigen ("1. Tag wählen", "2. Uhrzeit wählen"). */
  numbered?: boolean;
};

/**
 * Zwei einfache Schritte: Tag antippen, dann Uhrzeit antippen.
 * Freie Uhrzeiten sind große Buttons, belegte sind ausgegraut.
 */
export function DayPicker({
  days,
  selected,
  today,
  dayHref,
  slotHref,
  selectedSlot,
  currentSlot,
  numbered = true,
}: Props) {
  if (days.length === 0 || !selected) {
    return (
      <p className="rounded-3xl border border-dashed border-line-strong bg-card px-5 py-10 text-center text-lg text-muted">
        Gerade sind keine Termine frei.
        <br />
        Schau bald wieder vorbei!
      </p>
    );
  }

  return (
    <div className="space-y-7">
      <section aria-labelledby="schritt-tag">
        <StepTitle step={numbered ? 1 : undefined}>
          <span id="schritt-tag">Tag wählen</span>
        </StepTitle>
        <ul id="tage" className="scroll-strip -mx-4 flex scroll-px-4 gap-2 px-4 pb-1">
          {days.map((day) => {
            const date = parseDate(day.date);
            const active = day.date === selected.date;
            const full = day.freeCount === 0;
            return (
              <li key={day.date} className="shrink-0 snap-start">
                <Link
                  href={dayHref(day.date)}
                  scroll={false}
                  aria-current={active ? "true" : undefined}
                  aria-label={`${formatDayLong(day.date)}: ${full ? "ausgebucht" : `${day.freeCount} frei`}`}
                  className={`flex h-24 w-[4.5rem] flex-col items-center justify-center rounded-2xl border text-center transition-colors ${
                    active
                      ? "border-gold bg-gold text-on-gold"
                      : full
                        ? "border-transparent bg-raised/50 text-faint"
                        : "border-line-strong bg-card text-ink active:bg-raised"
                  }`}
                >
                  <span className="text-xs font-semibold uppercase">
                    {relativeDay(day.date, today) ?? date.toFormat("ccc")}
                  </span>
                  <span className="text-2xl leading-tight font-bold tabular-nums">
                    {date.toFormat("d")}
                  </span>
                  <span className="text-xs">{date.toFormat("LLL")}</span>
                  <span
                    className={`mt-0.5 text-[11px] font-medium ${
                      active ? "text-on-gold/70" : full ? "text-faint" : "text-emerald-400"
                    }`}
                  >
                    {full ? "voll" : `${day.freeCount} frei`}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <ScrollSelectedIntoView stripId="tage" selectedKey={selected.date} />
      </section>

      <section aria-labelledby="schritt-zeit">
        <StepTitle step={numbered ? 2 : undefined}>
          <span id="schritt-zeit">Uhrzeit wählen</span>
        </StepTitle>
        <p className="-mt-1 mb-3 text-base text-muted">{formatDayLong(selected.date)}</p>

        {selected.freeCount === 0 && (
          <p className="mb-3 rounded-2xl bg-raised px-4 py-3 text-base text-muted">
            An diesem Tag ist alles ausgebucht. Bitte wähle oben einen anderen Tag.
          </p>
        )}

        <ul className="grid grid-cols-3 gap-2.5">
          {selected.slots.map(({ slot, free }) => {
            const time = slotTime(slot);
            const isSelected = slot === selectedSlot;
            const isCurrent = slot === currentSlot;
            if (!free) {
              return (
                <li key={slot}>
                  <span
                    aria-disabled="true"
                    className={`flex h-16 flex-col items-center justify-center rounded-2xl ${
                      isCurrent ? "bg-gold/10 text-gold-light ring-1 ring-gold/40" : "bg-raised/50 text-faint"
                    }`}
                  >
                    <span className="text-lg font-semibold line-through decoration-1">{time}</span>
                    <span className="text-xs font-medium">{isCurrent ? "Aktuell" : "Belegt"}</span>
                  </span>
                </li>
              );
            }
            return (
              <li key={slot}>
                <Link
                  href={slotHref(slot)}
                  prefetch={false}
                  scroll={false}
                  aria-label={`${formatDayLong(selected.date)}, ${time} Uhr – frei`}
                  aria-current={isSelected ? "true" : undefined}
                  className={`flex h-16 flex-col items-center justify-center rounded-2xl border-2 transition-colors ${
                    isSelected
                      ? "border-gold bg-gold text-on-gold"
                      : "border-line-strong bg-card text-ink active:border-gold active:bg-raised"
                  }`}
                >
                  <span className="text-lg font-bold tabular-nums">{time}</span>
                  <span className={`text-xs font-medium ${isSelected ? "text-on-gold/70" : "text-emerald-400"}`}>
                    {isSelected ? "Gewählt" : "Frei"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
