import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ScissorsIcon } from "@/components/icons";
import { Card } from "@/components/ui";
import { isAdmin } from "@/lib/auth";
import { SHOP_NAME } from "@/lib/config";
import { safeAdminPath } from "@/lib/notice";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Anmelden",
  robots: { index: false, follow: false },
  manifest: "/verwaltung.webmanifest",
  appleWebApp: { capable: true, title: "Verwaltung", statusBarStyle: "default" },
};

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 pt-[calc(3rem+env(safe-area-inset-top))] pb-12">
      <div className="w-full space-y-6">
        <div className="flex flex-col items-center text-center">
          <span className="grid size-14 place-items-center rounded-full bg-stone-900 text-white">
            <ScissorsIcon className="size-6" />
          </span>
          <h1 className="mt-4 text-2xl font-bold">{SHOP_NAME}</h1>
          <p className="text-lg text-stone-600">Verwaltung</p>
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
