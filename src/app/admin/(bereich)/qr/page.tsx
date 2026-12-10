import type { Metadata } from "next";
import { Suspense } from "react";
import { CopyLink, PrintButton } from "@/components/client";
import { DownloadIcon, PrinterIcon } from "@/components/icons";
import { Logo } from "@/components/Logo";
import { CardSkeleton } from "@/components/Skeleton";
import { Alert, buttonClass } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { SHOP_NAME } from "@/lib/config";
import { qrSvgDataUrl } from "@/lib/qr";
import { getBaseUrl } from "@/lib/url";

export const metadata: Metadata = { title: "QR-Code" };

export default function QrPage() {
  return (
    <div className="space-y-5">
      <div className="print:hidden">
        <h1 className="text-2xl font-bold">QR-Code</h1>
        <p className="mt-1 text-base text-muted">
          Häng den QR-Code im Laden auf. Kunden scannen ihn und landen direkt bei deinen freien
          Terminen.
        </p>
      </div>
      <Suspense fallback={<CardSkeleton />}>
        <QrCode />
      </Suspense>
    </div>
  );
}

async function QrCode() {
  await requireAdmin();
  const url = await getBaseUrl();
  const image = await qrSvgDataUrl(url);
  const isLocal = /\/\/(localhost|127\.|192\.168\.|10\.)/.test(url);

  return (
    <div className="space-y-5">
      {isLocal && (
        <div className="print:hidden">
          <Alert tone="warning" title="Das ist die Test-Version">
            Der QR-Code zeigt auf <strong>{url}</strong>. Öffne diese Seite in der Online-Version
            (https://achicutz.netlify.app/admin/qr), dann stimmt der QR-Code automatisch.
          </Alert>
        </div>
      )}

      {/* Aushang (hell, zum Ausdrucken) – wird beim Drucken allein ausgegeben */}
      <div className="rounded-3xl bg-white p-6 text-center text-stone-950 print:p-0">
        <Logo size={128} className="mx-auto" />
        <p className="mt-4 text-3xl font-bold">{SHOP_NAME}</p>
        <p className="mt-1 text-lg font-medium text-[#8a6424]">Termin online buchen</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- lokal erzeugtes SVG */}
        <img src={image} alt={`QR-Code zu ${url}`} className="mx-auto mt-6 aspect-square w-full max-w-72" />
        <p className="mt-4 text-base text-stone-600">QR-Code mit der Handykamera scannen</p>
        <p className="mt-1 text-base font-semibold break-all">{url.replace(/^https?:\/\//, "")}</p>
      </div>

      <div className="grid gap-2 print:hidden">
        <a href="/admin/qr/pdf" className={buttonClass("primary", "w-full", "lg")} download>
          <DownloadIcon className="size-5" /> PDF zum Ausdrucken
        </a>
        <a href="/admin/qr/png" className={buttonClass("secondary", "w-full")} download>
          <DownloadIcon className="size-5" /> Als Bild (z. B. für Instagram)
        </a>
        <div className="grid grid-cols-2 gap-2">
          <PrintButton>
            <PrinterIcon className="size-5" /> Drucken
          </PrintButton>
          <CopyLink url={url} label="Adresse" />
        </div>
        <a href="/" target="_blank" rel="noreferrer" className="py-3 text-center text-base font-medium text-muted underline">
          So sehen es deine Kunden
        </a>
      </div>
    </div>
  );
}
