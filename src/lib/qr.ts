import "server-only";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { LOGO_JPEG_BASE64 } from "./logo-pdf";

const DARK = "#0f0d0b";

export async function qrSvgDataUrl(text: string): Promise<string> {
  const svg = await QRCode.toString(text, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 2,
    color: { dark: DARK, light: "#ffffff" },
  });
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** Hochauflösendes PNG (zum Einbinden in eigene Flyer o. Ä.). */
export async function qrPng(text: string): Promise<Buffer> {
  return QRCode.toBuffer(text, {
    type: "png",
    errorCorrectionLevel: "M",
    margin: 4,
    width: 1200,
    color: { dark: DARK, light: "#ffffff" },
  });
}

/** Standard-PDF-Schriften können nur WinAnsi-Zeichen (Latin-1) darstellen. */
function pdfSafe(text: string): string {
  return text.replace(/[^\x20-\x7E -ÿ–—„“”‘’…€]/g, "?");
}

/** DIN-A4-Aushang mit Logo, Name, QR-Code (als Vektorgrafik) und Adresse. */
export async function qrPdf(text: string, shopName: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`${pdfSafe(shopName)} – Termin buchen`);
  const page = doc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const ink = rgb(0.059, 0.051, 0.043);
  const muted = rgb(0.34, 0.33, 0.31);
  const gold = rgb(0.54, 0.39, 0.14);

  const centered = (value: string, y: number, size: number, font = regular, color = ink) => {
    const safe = pdfSafe(value);
    const textWidth = font.widthOfTextAtSize(safe, size);
    page.drawText(safe, { x: (width - textWidth) / 2, y, size, font, color });
  };

  // Logo (rund, auf weißem Grund)
  const logo = await doc.embedJpg(Buffer.from(LOGO_JPEG_BASE64, "base64"));
  const logoSize = 130;
  page.drawImage(logo, {
    x: (width - logoSize) / 2,
    y: height - 50 - logoSize,
    width: logoSize,
    height: logoSize,
  });

  centered(shopName, height - 230, 36, bold);
  centered("Termin online buchen", height - 266, 22, regular, gold);

  // QR-Code: Module zeilenweise als zusammenhängende Rechtecke zeichnen.
  const qr = QRCode.create(text, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const box = 320;
  const cell = box / n;
  const x0 = (width - box) / 2;
  const top = height - 300;
  for (let row = 0; row < n; row++) {
    let col = 0;
    while (col < n) {
      if (!qr.modules.get(row, col)) {
        col++;
        continue;
      }
      const start = col;
      while (col < n && qr.modules.get(row, col)) col++;
      page.drawRectangle({
        x: x0 + start * cell,
        y: top - (row + 1) * cell,
        width: (col - start) * cell,
        height: cell + 0.2, // minimale Überlappung gegen feine Linien
        color: ink,
      });
    }
  }

  const below = top - box;
  centered("QR-Code mit der Handykamera scannen", below - 45, 16, regular, muted);
  centered("und freien Termin auswählen.", below - 67, 16, regular, muted);
  centered(text.replace(/^https?:\/\//, ""), below - 110, 14, bold);

  return doc.save();
}
