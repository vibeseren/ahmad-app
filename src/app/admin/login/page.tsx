import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { Card } from "@/components/ui";
import { isAdmin } from "@/lib/auth";
import { SHOP_NAME } from "@/lib/config";
import { safeAdminPath } from "@/lib/notice";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Anmelden",
  robots: { index: false, follow: false },
  manifest: "/verwaltung.webmanifest",
  appleWebApp: { capable: true, title: "Verwaltung", statusBarStyle: "black-translucent" },
};

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 pt-[calc(3rem+env(safe-area-inset-top))] pb-12">
      <div className="w-full space-y-6">
        <div className="flex flex-col items-center text-center">
          <Logo size={104} preload className="ring-2 ring-gold/70 ring-offset-4 ring-offset-page" />
          <h1 className="mt-5 text-2xl font-bold">{SHOP_NAME}</h1>
          <p className="text-lg text-muted">Verwaltung</p>
        </div>
        <Card className="p-6">
          <Suspense fallback={<LoginForm next="/admin" />}>
            <LoginFormWithTarget searchParams={searchParams} />
          </Suspense>
        </Card>
      </div>
    </main>
  );
}

async function LoginFormWithTarget({ searchParams }: Pick<PageProps<"/admin/login">, "searchParams">) {
  if (await isAdmin()) redirect("/admin");
  const { weiter } = await searchParams;
  return <LoginForm next={safeAdminPath(weiter)} />;
}
