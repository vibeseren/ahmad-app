// Erzeugt aus dem runden Logo (src/assets/logo.webp) alle abgeleiteten Bilder:
// App-Symbole, Vorschaubild für geteilte Links und das Logo für den PDF-Aushang.
//
// Neues Logo: src/assets/logo.webp ersetzen (quadratisch, Logo als Kreis,
// außen transparent) und `npm run logo` ausführen.
// sharp ist über Next.js bereits installiert.
import { writeFile } from "node:fs/promises";
import sharp from "sharp";

const SOURCE = "src/assets/logo.webp";
// Hintergrund der App (siehe --color-page in src/app/globals.css)
const PAGE = "#0f0d0b";
const GOLD = "#dcaa55";
// Kleinere Dateien (256-Farben-Palette) – bei Symbolgröße nicht sichtbar
const PNG = { palette: true, quality: 92, effort: 10, compressionLevel: 9 };

const round = (size) => sharp(SOURCE).resize(size, size).png().toBuffer();

/** Logo (Durchmesser `logo`) mittig auf einer Fläche. */
async function onBackground({ width, height, logo, background, ring }) {
  const layers = [];
  if (ring) {
    const r = logo / 2 + ring.gap;
    layers.push({
      input: Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
          `<circle cx="${width / 2}" cy="${height / 2}" r="${r}" fill="none" stroke="${GOLD}" stroke-width="${ring.width}"/></svg>`,
      ),
      left: 0,
      top: 0,
    });
  }
  layers.push({
    input: await round(logo),
    left: Math.round((width - logo) / 2),
    top: Math.round((height - logo) / 2),
  });
  return sharp({ create: { width, height, channels: 4, background } }).composite(layers);
}

async function main() {
  // Browser-Tab und Android ("any"): rund, außen transparent
  await sharp(SOURCE).resize(64, 64).png(PNG).toFile("src/app/icon.png");
  await sharp(SOURCE).resize(192, 192).png(PNG).toFile("public/icons/icon-192.png");
  await sharp(SOURCE).resize(512, 512).png(PNG).toFile("public/icons/icon-512.png");

  // iPhone-Startbildschirm: keine Transparenz erlaubt
  await (await onBackground({ width: 180, height: 180, logo: 172, background: PAGE }))
    .flatten({ background: PAGE })
    .png(PNG)
    .toFile("src/app/apple-icon.png");

  // Android "maskable": Logo innerhalb der sicheren Zone (80 %)
  await (await onBackground({ width: 512, height: 512, logo: 400, background: PAGE }))
    .flatten({ background: PAGE })
    .png(PNG)
    .toFile("public/icons/maskable-512.png");

  // Vorschaubild, wenn ein Link geteilt wird (z. B. WhatsApp)
  await (
    await onBackground({
      width: 1200,
      height: 630,
      logo: 500,
      background: PAGE,
      ring: { gap: 10, width: 4 },
    })
  )
    .flatten({ background: PAGE })
    .jpeg({ quality: 85, mozjpeg: true })
    .toFile("src/app/opengraph-image.jpg");

  // Logo für den PDF-Aushang (weißer Hintergrund, als Code eingebettet)
  const pdfLogo = await sharp(SOURCE)
    .resize(420, 420)
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 85, mozjpeg: true })
    .toBuffer();
  await writeFile(
    "src/lib/logo-pdf.ts",
    "// Automatisch erzeugt von scripts/logo.mjs (npm run logo) – nicht von Hand ändern.\n" +
      `export const LOGO_JPEG_BASE64 =\n  "${pdfLogo.toString("base64")}";\n`,
  );

  console.log("Logo-Bilder erzeugt.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
