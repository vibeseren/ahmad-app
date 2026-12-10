import { isAdmin } from "@/lib/auth";
import { qrPng } from "@/lib/qr";
import { getBaseUrl } from "@/lib/url";

export async function GET() {
  if (!(await isAdmin())) return new Response("Nicht angemeldet", { status: 401 });
  const png = await qrPng(await getBaseUrl());
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": 'attachment; filename="termin-qr-code.png"',
      "Cache-Control": "private, no-store",
    },
  });
}
