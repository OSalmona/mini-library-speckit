import type { Formats } from "next-intl";
import type { AppLocale } from "./routing";

/**
 * Named formats for numbers and dates (T110-R6). Messages and components must use
 * these: plain `ar` formats numbers with Western digits, but T110-R11 requires
 * Arabic-Indic ones.
 */
export function getFormats(locale: AppLocale) {
  const numberingSystem = locale === "ar" ? "arab" : "latn";
  return {
    number: {
      integer: { maximumFractionDigits: 0, numberingSystem },
      year: { maximumFractionDigits: 0, useGrouping: false, numberingSystem },
    },
    dateTime: {
      dateLong: { dateStyle: "long", numberingSystem },
    },
  } satisfies Formats;
}

export type AppFormats = ReturnType<typeof getFormats>;
