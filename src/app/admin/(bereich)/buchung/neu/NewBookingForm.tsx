"use client";

import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/client";
import { Alert, Field, buttonClass } from "@/components/ui";
import { type NewBookingState, createBookingAction } from "../../../actions";

export function NewBookingForm({ slot, backHref }: { slot: string; backHref: string }) {
  const [state, formAction] = useActionState<NewBookingState, FormData>(createBookingAction, {});
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="slot" value={slot} />
      {state.error && <Alert tone="error" title={state.error} />}
      <Field
        label="Name des Kunden"
        name="name"
        required
        autoComplete="off"
        maxLength={80}
        defaultValue={state.values?.name}
        error={errors.name}
      />
      <Field
        label="Telefon"
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="off"
        maxLength={30}
        defaultValue={state.values?.phone}
        error={errors.phone}
      />
      <SubmitButton size="lg" className="w-full" pendingText="Wird gespeichert …">
        Termin eintragen
      </SubmitButton>
      <Link href={backHref} className={buttonClass("ghost", "w-full")}>
        Abbrechen
      </Link>
    </form>
  );
}
