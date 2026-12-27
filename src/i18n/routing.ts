import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["ar", "en"],
  defaultLocale: "ar",
  localePrefix: "always",
  // T110-R10: src/proxy.ts chooses the language, and only the language switcher
  // writes the cookie. next-intl must do neither.
  localeDetection: false,
  localeCookie: false,
});

export type AppLocale = (typeof routing.locales)[number];

/** Holds the visitor's remembered language (specs/001 data-model.md). */
export const LOCALE_COOKIE = "NEXT_LOCALE";

export const localeDirection: Record<AppLocale, "rtl" | "ltr"> = {
  ar: "rtl",
  en: "ltr",
};
