import { createFormatter } from "next-intl";
import { expect, test } from "vitest";
import { getFormats } from "@/i18n/formats";

test.each([
  ["ar", "١٬٢٣٤", "٢٧ ديسمبر ٢٠٢٦"],
  ["en", "1,234", "December 27, 2026"],
] as const)("formats numbers and dates in %s", (locale, number, date) => {
  const format = createFormatter({
    locale,
    formats: getFormats(locale),
    timeZone: "Africa/Cairo",
  });
  expect(format.number(1234, "integer")).toBe(number);
  // Still 26 December in UTC, but already the 27th in Cairo
  expect(format.dateTime(new Date("2026-12-26T22:30:00Z"), "dateLong")).toBe(date);
});
