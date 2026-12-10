"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";
import { SubmitButton } from "@/components/client";
import { Alert, Field, buttonClass } from "@/components/ui";
import { type BookingFormState, bookAction } from "../actions";

const STORAGE_KEY = "termin-kontakt";
const FIELDS = ["name", "phone", "email"] as const;

/** Merkt sich Name/Telefon/E-Mail auf dem Handy des Kunden für die nächste Buchung. */
function rememberContact(form: HTMLFormElement) {
  try {
    const data = Object.fromEntries(FIELDS.map((f) => [f, String(new FormData(form).get(f) ?? "")]));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Speichern nicht möglich (z. B. privater Modus) – kein Problem.
  }
}

export function BookingForm({ slot, backHref }: { slot: string; backHref: string }) {
  const [state, formAction] = useActionState<BookingFormState, FormData>(bookAction, {});
  const errors = state.fieldErrors ?? {};

  // Gemerkte Angaben vom letzten Mal eintragen (nur in leere Felder).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Record<string, string>;
      for (const field of FIELDS) {
        const input = document.getElementById(`feld-${field}`) as HTMLInputElement | null;
        if (input && !input.value && saved[field]) input.value = saved[field];
      }
    } catch {
      // Nichts gemerkt oder nicht lesbar.
    }
  }, []);

  return (
    <form action={formAction} onSubmit={(e) => rememberContact(e.currentTarget)} className="space-y-5">
      <input type="hidden" name="slot" value={slot} />
      {/* Honeypot gegen Spam-Bots – für Menschen unsichtbar */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {state.error && (
        <Alert tone="error" title={state.error}>
          {state.chooseOther && (
            <Link href={backHref} className="font-semibold underline">
              Anderen Termin wählen
            </Link>
          )}
        </Alert>
      )}

      <Field
        label="Dein Name"
        name="name"
        required
        autoComplete="name"
        maxLength={80}
        placeholder="Vor- und Nachname"
        defaultValue={state.values?.name}
        error={errors.name}
      />
      <Field
        label="Telefon"
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        maxLength={30}
        placeholder="z. B. 0170 1234567"
        defaultValue={state.values?.phone}
        error={errors.phone}
        hint="Falls wir dich erreichen müssen."
      />
      <Field
        label="E-Mail"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        maxLength={120}
        placeholder="name@beispiel.de"
        defaultValue={state.values?.email}
        error={errors.email}
      />

      <SubmitButton size="lg" className="w-full" pendingText="Wird gesendet …">
        Termin anfragen
      </SubmitButton>

      <p className="text-sm leading-relaxed text-stone-500">
        Wir speichern nur diese Angaben, um deinen Termin zu verwalten. Andere Kunden sehen deinen
        Namen nicht. Dein Handy merkt sich die Angaben für die nächste Buchung.
      </p>

      <Link href={backHref} className={buttonClass("ghost", "w-full")}>
        Zurück
      </Link>
    </form>
  );
}
