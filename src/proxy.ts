import { type NextRequest, NextResponse } from "next/server";
import { localeFromPath, withLocale } from "@/i18n/locale-path";
import { LOCALE_COOKIE, routing } from "@/i18n/routing";

/**
 * Sends addresses that name no supported language to the remembered one, or to
 * Arabic (P001-FR05, T110-R10). The browser's language is deliberately ignored.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (localeFromPath(pathname)) return NextResponse.next();

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale =
    routing.locales.find((candidate) => candidate === saved) ??
    routing.defaultLocale;

  const url = request.nextUrl.clone();
  url.pathname = withLocale(pathname, locale);
  return NextResponse.redirect(url, 307);
}

export const config = {
  matcher: ["/((?!_next/|favicon\\.ico$).*)"],
};
