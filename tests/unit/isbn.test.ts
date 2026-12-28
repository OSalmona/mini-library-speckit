import { expect, test } from "vitest";
import { toIsbn13 } from "@/lib/isbn";

test.each([
  ["9780306406157"],
  ["978-0-306-40615-7"],
  [" 978 0 306 40615 7 "],
  ["978–0–306–40615–7"], // en dashes
  ["٩٧٨٠٣٠٦٤٠٦١٥٧"],
  ["\u200e9780306406157\u200f"], // direction marks from a copied text
  ["0306406152"],
  ["0-306-40615-2"],
])("%s is one ISBN", (input) => {
  expect(toIsbn13(input)).toBe("9780306406157");
});

test("accepts X as an ISBN-10 check digit, and 979", () => {
  expect(toIsbn13("080442957X")).toBe("9780804429573");
  expect(toIsbn13("0-8044-2957-x")).toBe("9780804429573");
  expect(toIsbn13("9791034304967")).toBe("9791034304967");
});

test.each([
  ["", "empty"],
  ["9780306406158", "wrong ISBN-13 check digit"],
  ["0306406153", "wrong ISBN-10 check digit"],
  ["X306406152", "X in the wrong place"],
  ["978030640615X", "X in an ISBN-13"],
  ["9770306406150", "another prefix"],
  ["978030640615", "too short"],
  ["97803064061577", "too long"],
  ["978.0306406157", "another separator"],
])("rejects %s: %s", (input) => {
  expect(toIsbn13(input)).toBeUndefined();
});
