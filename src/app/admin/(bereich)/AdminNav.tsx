"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarIcon, ClockIcon, QrIcon } from "@/components/icons";

const ITEMS = [
  { href: "/admin", label: "Termine", Icon: CalendarIcon },
  { href: "/admin/verfuegbarkeit", label: "Arbeitszeiten", Icon: ClockIcon },
  { href: "/admin/qr", label: "QR-Code", Icon: QrIcon },
];

/** Tableiste mit Hervorhebung der aktuellen Seite. */
export function AdminNav() {
  return <AdminTabBar pathname={usePathname()} />;
}

/** Unten fixierte Tableiste. Ohne pathname (Ladezustand) ohne Hervorhebung. */
export function AdminTabBar({ pathname }: { pathname?: string }) {
  return (
    <nav
      aria-label="Verwaltung"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 pb-safe backdrop-blur print:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-md grid-cols-3">
        {ITEMS.map(({ href, label, Icon }) => {
          const active =
            pathname !== undefined &&
            (href === "/admin"
              ? pathname === "/admin" || pathname.startsWith("/admin/buchung")
              : pathname.startsWith(href));
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-full flex-col items-center justify-center gap-1 text-xs font-semibold ${
                  active ? "text-stone-900" : "text-stone-500"
                }`}
              >
                <span
                  className={`grid h-7 w-14 place-items-center rounded-full transition-colors ${
                    active ? "bg-stone-900 text-white" : ""
                  }`}
                >
                  <Icon className="size-5" />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
