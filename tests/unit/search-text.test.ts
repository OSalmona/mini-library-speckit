import { expect, test } from "vitest";
import { normaliseForSearch, toSearchTerm } from "@/lib/search-text";

test.each([
  ["Harry POTTER", "harry potter"],
  ["أحمد إبراهيم آدم", "احمد ابراهيم ادم"],
  ["مكتبة", "مكتبه"],
  ["مصطفى", "مصطفي"],
  ["مُحَمَّدٌ", "محمد"],
  ["كـــتاب", "كتاب"], // stretched letters
  ["الجزء ٢", "الجزء 2"],
  ["  two \n\t words ", "two words"],
  ["a\u0000b", "a b"],
])("%j becomes %j", (text, expected) => {
  expect(normaliseForSearch(text)).toBe(expected);
});

test("normalising twice changes nothing more", () => {
  const once = normaliseForSearch("أَلْفُ لَيْلَةٍ وَلَيْلَة ١٠٠١");
  expect(normaliseForSearch(once)).toBe(once);
});

test.each([
  ["أحمد", "احمد"],
  ["978-0-306-40615-7", "9780306406157"],
  ["٩٧٨ ٠٣٠٦", "9780306"],
  ["0-306-40615-2", "9780306406157"], // a complete ISBN-10
  ["1984", "1984"],
  ["catch-22", "catch-22"],
  ["   ", ""],
  ["-", "-"],
])("searching for %j looks for %j", (input, expected) => {
  expect(toSearchTerm(input)).toBe(expected);
});
