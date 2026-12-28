import { type NextRequest, NextResponse } from "next/server";
import { localeFromPath, withLocale } from "@/i18n/locale-path";
import { LOCALE_COOKIE, routing } from "@/i18n/routing";
import { refreshSession } from "@/server/services/auth";

// Better Auth adds a prefix to the name on HTTPS.
const SESSION_COOKIE = /^(__Secure-)?better-auth\.session_token$/;

/**
 * Gives the session another 30 minutes, because pages can't set cookies
 * (T520-R1). It decides nothing about access: pages and actions do that.
 */
async function continueWithSession(request: NextRequest) {
  const response = NextResponse.next();
  const hasSession = request.cookies.getAll().some(({ name }) => SESSION_COOKIE.test(name));
  if (request.method !== "GET" || !hasSession) return response;
  try {
    for (const cookie of await refreshSession(request.headers)) {
      response.headers.append("set-cookie", cookie);
    }
  } catch {
    console.error("The session couldn't be renewed");
  }
  return response;
}

/**
 * Sends addresses that name no supported language to the remembered one, or to
 * Arabic (P001-FR05, T110-R10). The browser's language is deliberately ignored.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (localeFromPath(pathname)) return continueWithSession(request);

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale =
    routing.locales.find((candidate) => candidate === saved) ??
    routing.defaultLocale;

  const url = request.nextUrl.clone();
  url.pathname = withLocale(pathname, locale);
  return NextResponse.redirect(url, 307);
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/|favicon\\.ico$).*)",
      // Next.js loading a link ahead of time isn't activity by the user. Its
      // links always name a language, so they need no redirect either.
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
