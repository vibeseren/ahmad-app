import type { MetadataRoute } from "next";
import { SHOP_NAME } from "@/lib/config";

// Web-App-Manifest für Kunden: "Zum Startbildschirm hinzufügen" auf dem Handy.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SHOP_NAME} – Termin buchen`,
    short_name: SHOP_NAME,
    description: `Freie Termine bei ${SHOP_NAME} ansehen und online buchen.`,
    lang: "de",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fafaf9",
    theme_color: "#1c1917",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
