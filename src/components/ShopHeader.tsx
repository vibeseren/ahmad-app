import Link from "next/link";
import { SHOP_NAME, SLOT_MINUTES } from "@/lib/config";
import { Logo } from "./Logo";

/** Kundenseite: Kopfbereich mit großem Logo (Startseite) oder schmal (Unterseiten). */
export function CustomerPage({ hero = false, children }: { hero?: boolean; children: React.ReactNode }) {
  return (
    <>
      {hero ? <ShopHero /> : <ShopHeader />}
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">{children}</main>
    </>
  );
}

function ShopHero() {
  return (
    <header className="relative overflow-hidden pt-safe">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(220,170,85,0.22),transparent_70%)]"
      />
      <div className="relative mx-auto flex max-w-md flex-col items-center px-4 pt-8 text-center">
        <Logo size={120} preload className="ring-2 ring-gold/70 ring-offset-4 ring-offset-page" />
        <h1 className="mt-5 text-3xl font-bold tracking-tight">{SHOP_NAME}</h1>
        <p className="mt-1 text-lg text-gold-light">Termin online buchen</p>
        <p className="mt-0.5 text-base text-subtle">Haarschnitt · {SLOT_MINUTES} Minuten</p>
      </div>
    </header>
  );
}

function ShopHeader() {
  return (
    <header className="border-b border-line bg-card pt-safe">
      <div className="mx-auto flex max-w-md items-center px-4 py-3">
        <Link href="/" className="flex items-center gap-3">
          <Logo size={48} className="ring-1 ring-gold/60" />
          <span className="text-xl font-semibold">{SHOP_NAME}</span>
        </Link>
      </div>
    </header>
  );
}
