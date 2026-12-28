import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { AccountMenu, AccountMenuFallback } from "./account-menu";
import { LanguageSwitcher, LanguageSwitcherForm } from "./language-switcher";
import { MainNav, MainNavLinks } from "./main-nav";

export async function SiteHeader() {
  const t = await getTranslations("App");
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="text-lg font-semibold">
          {t("name")}
        </Link>
        {/* The path of an unknown address isn't known when pages are prerendered. */}
        <Suspense fallback={<MainNavLinks />}>
          <MainNav />
        </Suspense>
        <div className="ms-auto flex min-h-10 flex-wrap items-center gap-4">
          <Suspense fallback={<AccountMenuFallback />}>
            <AccountMenu />
          </Suspense>
          <Suspense fallback={<LanguageSwitcherForm returnTo="/" />}>
            <LanguageSwitcher />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
