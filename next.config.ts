import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Alle Seiten werden pro Anfrage frisch gerendert – freie Termine sind damit
  // immer aktuell. (Cache Components / Partial Prerendering bewusst nicht aktiv.)
  cacheComponents: false,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Nicht in fremde Seiten einbetten (Clickjacking-Schutz)
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Persönliche Terminlinks nicht als Referrer an andere Seiten weitergeben
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
