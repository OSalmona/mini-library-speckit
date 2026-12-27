import { expect, test } from "vitest";
import { localeFromPath, withLocale } from "@/i18n/locale-path";

test.each([
  ["/ar", "ar"],
  ["/en/books", "en"],
  ["/en?x=1", "en"],
  ["/", undefined],
  ["/english", undefined],
  ["/fr/books", undefined],
  [null, undefined],
])("finds the locale in %j", (path, locale) => {
  expect(localeFromPath(path)).toBe(locale);
});

test.each([
  ["/", "/en"],
  ["/ar", "/en"],
  ["/ar?x=1", "/en?x=1"],
  ["/ar/books?q=x", "/en/books?q=x"],
  ["/fr/books", "/en/fr/books"],
  ["/arabic", "/en/arabic"],
])("moves %j to English", (path, result) => {
  expect(withLocale(path, "en")).toBe(result);
});
