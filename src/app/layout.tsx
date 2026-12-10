import type { Metadata, Viewport } from "next";
import { SHOP_NAME } from "@/lib/config";
import { getBaseUrl } from "@/lib/url";
import "./globals.css";

const TITLE = `${SHOP_NAME} – Termin buchen`;
const DESCRIPTION = `Freie Termine bei ${SHOP_NAME} ansehen und direkt online buchen.`;

export async function generateMetadata(): Promise<Metadata> {
  return {
    // Absolute Adresse für das Vorschaubild (opengraph-image.jpg), z. B. in WhatsApp
    metadataBase: new URL(await getBaseUrl()),
    title: { default: TITLE, template: `%s · ${SHOP_NAME}` },
    description: DESCRIPTION,
    openGraph: { title: TITLE, description: DESCRIPTION, siteName: SHOP_NAME, locale: "de_DE", type: "website" },
    // "Zum Home-Bildschirm hinzufügen" öffnet die App wie eine richtige App (iPhone).
    appleWebApp: { capable: true, title: SHOP_NAME, statusBarStyle: "black-translucent" },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  themeColor: "#0f0d0b",
  colorScheme: "dark",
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
