"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Link, usePathname } from "@/i18n/navigation";

const AUTH_PAGES = ["/login", "/register", "/forgot-password", "/reset-password", "/verify-email"];
const linkClass = "inline-flex min-h-10 items-center underline-offset-4 hover:underline";

/** Login and registration links. `returnTo` is where to go afterwards. */
export function AccountLinks({ returnTo }: { returnTo?: string }) {
  const t = useTranslations("Account");
  const query = returnTo ? { returnTo } : undefined;
  return (
    <>
      <Link href={{ pathname: "/login", query }} className={linkClass}>
        {t("logIn")}
      </Link>
      <Link href={{ pathname: "/register", query }} className={linkClass}>
        {t("register")}
      </Link>
    </>
  );
}

/** The same links, coming back to the current page unless it is an account page. */
export function AccountLinksHere() {
  const locale = useLocale();
  const pathname = usePathname();
  const query = useSearchParams().toString();
  if (pathname === "/" || AUTH_PAGES.includes(pathname)) return <AccountLinks />;
  return <AccountLinks returnTo={`/${locale}${pathname}${query && `?${query}`}`} />;
}
