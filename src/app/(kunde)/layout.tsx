import Link from "next/link";
import { ScissorsIcon } from "@/components/icons";
import { DATENSCHUTZ_URL, IMPRESSUM_URL, SHOP_NAME } from "@/lib/config";

export default function CustomerLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-stone-900 pt-safe text-white">
        <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-4">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-full bg-white/10 ring-1 ring-white/15">
              <ScissorsIcon className="size-5" />
            </span>
            <span className="text-xl font-semibold">{SHOP_NAME}</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">{children}</main>

      <footer className="mx-auto w-full max-w-md px-4 pt-4 pb-[calc(2rem+env(safe-area-inset-bottom))] text-center text-sm text-stone-500">
        <p>© {SHOP_NAME}</p>
        {(IMPRESSUM_URL || DATENSCHUTZ_URL) && (
          <p className="mt-2 space-x-4">
            {IMPRESSUM_URL && (
              <a href={IMPRESSUM_URL} className="underline">
                Impressum
              </a>
            )}
            {DATENSCHUTZ_URL && (
              <a href={DATENSCHUTZ_URL} className="underline">
                Datenschutz
              </a>
            )}
          </p>
        )}
      </footer>
    </div>
  );
}
