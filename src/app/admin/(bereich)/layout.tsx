import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LogoutIcon, ScissorsIcon } from "@/components/icons";
import { SHOP_NAME } from "@/lib/config";
import { logoutAction } from "../actions";
import { AdminNav, AdminTabBar } from "./AdminNav";

export const metadata: Metadata = {
  title: { default: "Verwaltung", template: `%s · Verwaltung · ${SHOP_NAME}` },
  robots: { index: false, follow: false },
  manifest: "/verwaltung.webmanifest",
  appleWebApp: { capable: true, title: "Verwaltung", statusBarStyle: "default" },
};

// Höhe der Tableiste (h-16) inkl. Home-Indikator; Aktionsleisten sitzen darüber.
const shellStyle = {
  "--bottom-nav": "calc(4rem + env(safe-area-inset-bottom))",
  "--action-pad": "0.75rem",
} as React.CSSProperties;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex flex-1 flex-col" style={shellStyle}>
      <header className="sticky top-0 z-10 border-b border-stone-200 bg-white/95 pt-safe backdrop-blur print:hidden">
        <div className="mx-auto flex h-14 max-w-md items-center gap-3 px-4">
          <Link href="/admin" className="flex min-w-0 items-center gap-2 text-lg font-semibold">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-stone-900 text-white">
              <ScissorsIcon className="size-4" />
            </span>
            <span className="truncate">{SHOP_NAME}</span>
          </Link>
          <form action={logoutAction} className="ml-auto">
            <button
              type="submit"
              className="flex h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-medium text-stone-600 active:bg-stone-100"
            >
              <LogoutIcon className="size-4" />
              Abmelden
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md flex-1 px-4 pt-5 pb-[calc(var(--bottom-nav)+2rem)]">
        {children}
      </main>

      <Suspense fallback={<AdminTabBar />}>
        <AdminNav />
      </Suspense>
    </div>
  );
}
