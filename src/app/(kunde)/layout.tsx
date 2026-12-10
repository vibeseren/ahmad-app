import { DATENSCHUTZ_URL, IMPRESSUM_URL, SHOP_NAME } from "@/lib/config";

// Kopfbereich und <main> kommen aus <CustomerPage> (Startseite mit großem Logo).
export default function CustomerLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      {children}

      <footer className="mx-auto w-full max-w-md px-4 pt-4 pb-[calc(2rem+env(safe-area-inset-bottom))] text-center text-sm text-subtle">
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
