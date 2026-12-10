"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/client";
import { Alert, Field } from "@/components/ui";
import { type LoginState, loginAction } from "../actions";

export function LoginForm({ next }: { next: string }) {
  const [state, formAction] = useActionState<LoginState, FormData>(loginAction, {});
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="weiter" value={next} />
      {state.error && <Alert tone="error" title={state.error} />}
      <Field
        label="Passwort"
        name="password"
        type="password"
        required
        autoComplete="current-password"
        autoFocus
      />
      <SubmitButton size="lg" className="w-full" pendingText="Anmelden …">
        Anmelden
      </SubmitButton>
      <p className="text-center text-sm text-stone-500">Du bleibst 30 Tage angemeldet.</p>
    </form>
  );
}
