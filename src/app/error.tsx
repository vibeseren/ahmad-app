"use client";

import { buttonClass } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Da ist etwas schiefgelaufen</h1>
      <p className="text-lg text-stone-600">Bitte versuche es gleich noch einmal.</p>
      <button type="button" onClick={reset} className={buttonClass("primary", "w-full", "lg")}>
        Erneut versuchen
      </button>
    </main>
  );
}
