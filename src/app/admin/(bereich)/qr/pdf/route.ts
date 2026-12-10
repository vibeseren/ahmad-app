import { isAdmin } from "@/lib/auth";
import { SHOP_NAME } from "@/lib/config";
import { qrPdf } from "@/lib/qr";
import { getBaseUrl } from "@/lib/url";

export async function GET() {
  if (!(await isAdmin())) return new Response("Nicht angemeldet", { status: 401 });
  const pdf = await qrPdf(await getBaseUrl(), SHOP_NAME);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="termin-qr-code.pdf"',
      "Cache-Control": "private, no-store",
    },
  });
}
