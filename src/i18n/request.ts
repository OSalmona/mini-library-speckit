import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { notFound } from "next/navigation";
import * as rootParams from "next/root-params";
import { getFormats } from "./formats";
import { routing } from "./routing";

export default getRequestConfig(async ({ locale: requested }) => {
  // Root params don't work in Server Actions, so callers there pass a locale.
  const locale = requested ?? (await rootParams.locale());
  if (!hasLocale(routing.locales, locale)) notFound();

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
    formats: getFormats(locale),
    timeZone: "Africa/Cairo",
  };
});
