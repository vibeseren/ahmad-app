import type { Metadata, Viewport } from "next";
import { SHOP_NAME } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${SHOP_NAME} – Termin buchen`, template: `%s · ${SHOP_NAME}` },
  description: `Freie Termine bei ${SHOP_NAME} ansehen und direkt online buchen.`,
  // "Zum Home-Bildschirm hinzufügen" öffnet die App wie eine richtige App (iPhone).
  appleWebApp: { capable: true, title: SHOP_NAME, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#1c1917",
  width: "device-width",
  initialScale: 1,
  // Inhalt bis unter Notch/Home-Indikator; Abstände über env(safe-area-inset-*)
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className="h-full">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
