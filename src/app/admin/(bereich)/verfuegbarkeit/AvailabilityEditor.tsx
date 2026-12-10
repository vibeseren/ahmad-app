"use client";

import { useState, useTransition } from "react";
import { saveAvailabilityAction } from "@/app/admin/actions";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { Alert, buttonClass } from "@/components/ui";
import type { AffectedBooking } from "@/lib/availability";
import { SLOT_MINUTES, TIME_STEP_MINUTES } from "@/lib/config";
import { formatMinutes, formatSlotShort, parseTime } from "@/lib/time";

type Range = { start: string; end: string };

export type EditorDay = {
  date: string;
  label: string;
  ranges: Range[];
  bookingCount: number;
};

type Status =
  | { kind: "idle" }
  | { kind: "saved" }
  | { kind: "error"; message: string }
  | { kind: "confirm"; affected: AffectedBooking[] };

const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const STATUS_LABEL: Record<string, string> = {
  REQUESTED: "angefragt",
  CONFIRMED: "bestätigt",
  PROPOSED: "Vorschlag",
};

/** Uhrzeiten im 15-Minuten-Raster (00:00–24:00), immer im 24-Stunden-Format. */
const TIME_OPTIONS = Array.from({ length: (24 * 60) / TIME_STEP_MINUTES + 1 }, (_, i) =>
  formatMinutes(i * TIME_STEP_MINUTES),
);

/** Anzahl Termine eines Tages (Vorschau). */
function preview(ranges: Range[]): { count: number; invalid: boolean } {
  let count = 0;
  for (const r of ranges) {
    const start = parseTime(r.start);
    const end = parseTime(r.end);
    if (start === null || end === null || end <= start) return { count: 0, invalid: true };
    count += Math.floor((end - start) / SLOT_MINUTES);
  }
  return { count, invalid: false };
}

function nextRange(ranges: Range[]): Range {
  const last = ranges.at(-1);
  if (!last) return { start: "08:00", end: "17:00" };
  const start = parseTime(last.end) ?? 12 * 60;
  return {
    start: formatMinutes(Math.min(start + 60, 23 * 60)),
    end: formatMinutes(Math.min(start + 4 * 60, 24 * 60)),
  };
}

export function AvailabilityEditor({
  week,
  initialDays,
  previousWeek,
}: {
  week: string;
  initialDays: EditorDay[];
  previousWeek: Range[][];
}) {
  const [days, setDays] = useState(initialDays);
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [pending, startTransition] = useTransition();

  const [quickDays, setQuickDays] = useState([true, true, true, true, true, false, false]);
  const [quickFrom, setQuickFrom] = useState("08:00");
  const [quickTo, setQuickTo] = useState("17:00");

  const hasPrevious = previousWeek.some((r) => r.length > 0);
  const weekIsEmpty = days.every((d) => d.ranges.length === 0);

  function update(next: EditorDay[]) {
    setDays(next);
    setDirty(true);
    setStatus({ kind: "idle" });
  }

  function setRanges(dayIndex: number, ranges: Range[]) {
    update(days.map((d, i) => (i === dayIndex ? { ...d, ranges } : d)));
  }

  function applyQuick() {
    update(days.map((d, i) => (quickDays[i] ? { ...d, ranges: [{ start: quickFrom, end: quickTo }] } : d)));
  }

  function copyPrevious() {
    update(days.map((d, i) => ({ ...d, ranges: previousWeek[i].map((r) => ({ ...r })) })));
  }

  function save(force: boolean) {
    const payload = days.map((d) => ({
      date: d.date,
      windows: d.ranges.map((r) => ({
        startMin: parseTime(r.start) ?? -1,
        endMin: parseTime(r.end) ?? -1,
      })),
    }));
    startTransition(async () => {
      const result = await saveAvailabilityAction({ week, days: payload, force });
      if (result.ok) {
        setDirty(false);
        setStatus({ kind: "saved" });
      } else if ("needsConfirmation" in result) {
        setStatus({ kind: "confirm", affected: result.affected });
      } else {
        setStatus({ kind: "error", message: result.error });
      }
    });
  }

  return (
    <div className="space-y-5">
      {weekIsEmpty && hasPrevious && (
        <button type="button" onClick={copyPrevious} className={buttonClass("primary", "w-full", "lg")}>
          Wie letzte Woche übernehmen
        </button>
      )}

      {/* Schnell ausfüllen */}
      <section className="rounded-3xl border border-stone-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold">Schnell ausfüllen</h2>
        <p className="mt-0.5 text-base text-stone-600">Tage antippen, Uhrzeit wählen, übernehmen.</p>
        <div className="mt-3 grid grid-cols-7 gap-1" role="group" aria-label="Tage">
          {WEEKDAYS.map((label, i) => (
            <button
              key={label}
              type="button"
              aria-pressed={quickDays[i]}
              onClick={() => setQuickDays(quickDays.map((v, j) => (j === i ? !v : v)))}
              className={`h-12 rounded-xl text-base font-semibold ${
                quickDays[i] ? "bg-stone-900 text-white" : "bg-stone-100 text-stone-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <TimeSelect label="Von" value={quickFrom} onChange={setQuickFrom} />
          <TimeSelect label="Bis" value={quickTo} onChange={setQuickTo} />
        </div>
        <button type="button" onClick={applyQuick} className={buttonClass("secondary", "mt-3 w-full")}>
          Für die gewählten Tage übernehmen
        </button>
        {!weekIsEmpty && (
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-stone-100 pt-3">
            <button type="button" onClick={copyPrevious} disabled={!hasPrevious} className={buttonClass("ghost")}>
              Wie letzte Woche
            </button>
            <button
              type="button"
              onClick={() => update(days.map((d) => ({ ...d, ranges: [] })))}
              className={buttonClass("ghost")}
            >
              Alles leeren
            </button>
          </div>
        )}
      </section>

      {/* Tage */}
      <div className="space-y-3">
        {days.map((day, dayIndex) => {
          const { count, invalid } = preview(day.ranges);
          return (
            <section key={day.date} className="rounded-3xl border border-stone-200 bg-white p-4 shadow-sm">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-lg font-semibold">{day.label}</h3>
                <span className="text-base text-stone-500">
                  {day.ranges.length === 0
                    ? "frei (geschlossen)"
                    : invalid
                      ? "Uhrzeit prüfen"
                      : `${count} ${count === 1 ? "Termin" : "Termine"}`}
                </span>
              </div>
              {day.bookingCount > 0 && (
                <p className="mt-1 text-sm font-medium text-amber-700">
                  {day.bookingCount} {day.bookingCount === 1 ? "Buchung" : "Buchungen"} an diesem Tag
                </p>
              )}
              <ul className="mt-3 space-y-2">
                {day.ranges.map((range, rangeIndex) => (
                  <li key={rangeIndex} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                    <TimeSelect
                      label="Von"
                      value={range.start}
                      onChange={(v) =>
                        setRanges(dayIndex, day.ranges.map((r, j) => (j === rangeIndex ? { ...r, start: v } : r)))
                      }
                    />
                    <TimeSelect
                      label="Bis"
                      value={range.end}
                      onChange={(v) =>
                        setRanges(dayIndex, day.ranges.map((r, j) => (j === rangeIndex ? { ...r, end: v } : r)))
                      }
                    />
                    <button
                      type="button"
                      onClick={() => setRanges(dayIndex, day.ranges.filter((_, j) => j !== rangeIndex))}
                      className={buttonClass("ghost", "", "icon")}
                      aria-label={`Zeit ${range.start}–${range.end} entfernen`}
                    >
                      <TrashIcon className="size-5" />
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => setRanges(dayIndex, [...day.ranges, nextRange(day.ranges)])}
                className="mt-2 inline-flex h-11 items-center gap-1.5 text-base font-medium text-stone-700"
              >
                <PlusIcon className="size-5" /> {day.ranges.length === 0 ? "Arbeitszeit eintragen" : "Weitere Zeit (z. B. nach Pause)"}
              </button>
            </section>
          );
        })}
      </div>

      {/* Speichern */}
      <div className="h-24" aria-hidden="true" />
      <div className="action-bar border-t border-stone-200 bg-white/95 px-4 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur">
        <div className="mx-auto max-h-[60vh] max-w-md space-y-3 overflow-y-auto">
          {status.kind === "error" && <Alert tone="error" title={status.message} />}
          {status.kind === "saved" && <Alert tone="success" title="Gespeichert." />}
          {status.kind === "confirm" && (
            <Alert tone="warning" title="Achtung: Diese Termine liegen dann außerhalb deiner Arbeitszeit">
              <ul className="mt-1 list-disc pl-4">
                {status.affected.map((b) => (
                  <li key={b.id}>
                    {formatSlotShort(b.slotStart)} – {b.name} ({STATUS_LABEL[b.status] ?? b.status})
                  </li>
                ))}
              </ul>
              <p className="mt-2">
                Die Termine werden <strong>nicht gelöscht</strong>. Bitte verschiebe sie oder sage sie
                bei Bedarf selbst ab.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => save(true)} disabled={pending} className={buttonClass("primary")}>
                  Trotzdem speichern
                </button>
                <button type="button" onClick={() => setStatus({ kind: "idle" })} className={buttonClass("secondary")}>
                  Abbrechen
                </button>
              </div>
            </Alert>
          )}
          <button
            type="button"
            onClick={() => save(false)}
            disabled={pending || !dirty || status.kind === "confirm"}
            className={buttonClass("primary", "w-full", "lg")}
          >
            {pending ? "Wird gespeichert …" : dirty ? "Woche speichern" : "Alles gespeichert ✓"}
          </button>
        </div>
      </div>
    </div>
  );
}

function TimeSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium text-stone-600">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-lg text-stone-900 tabular-nums focus:border-stone-900 focus:ring-2 focus:ring-stone-200 focus:outline-none"
      >
        {!TIME_OPTIONS.includes(value) && <option value={value}>{value}</option>}
        {TIME_OPTIONS.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
    </label>
  );
}
