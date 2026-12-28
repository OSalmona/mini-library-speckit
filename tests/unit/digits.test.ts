import { expect, test } from "vitest";
import { toWesternDigits } from "@/lib/digits";

test.each([
  ["٠1٢3", "0123"],
  ["٠١٠-١٢٣", "010-123"],
  ["كتاب ٥", "كتاب 5"],
  ["٠١٢٣٤٥٦٧٨٩", "0123456789"],
  ["", ""],
])("converts %j to %j", (input, output) => {
  expect(toWesternDigits(input)).toBe(output);
});
