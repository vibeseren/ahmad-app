import { SHOP_NAME } from "@/lib/config";

// Eigenes Manifest für den Admin-Bereich: Als App auf dem Handy installiert,
// öffnet sie direkt die Verwaltung statt der Kundenansicht.
export function GET() {
  return Response.json(
    {
      name: `${SHOP_NAME} – Verwaltung`,
      short_name: "Verwaltung",
      lang: "de",
      start_url: "/admin",
      scope: "/admin",
      display: "standalone",
      orientation: "portrait",
      background_color: "#fafaf9",
      theme_color: "#1c1917",
      icons: [
        { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
        { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
