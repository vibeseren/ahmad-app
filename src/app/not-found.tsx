import Link from "next/link";
import { buttonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <p className="text-5xl font-bold text-stone-300">404</p>
      <h1 className="text-2xl font-semibold">Seite nicht gefunden</h1>
      <p className="text-lg text-stone-600">
        Diese Seite gibt es nicht (mehr). Prüfe den Link oder buche einen neuen Termin.
      </p>
      <Link href="/" className={buttonClass("primary", "w-full", "lg")}>
        Zur Terminbuchung
      </Link>
    </main>
  );
}
