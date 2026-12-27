import { expect, test } from "vitest";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";
import { findProblems } from "../setup/message-checks";

test("the catalogues match and are complete", () => {
  expect(findProblems(ar, en)).toEqual([]);
});

test("the check catches each kind of mistake", () => {
  expect(findProblems({ a: { b: "x" } }, { a: { b: "x", c: "y" } })).toEqual([
    "ar: missing a.c",
  ]);
  expect(findProblems({ a: "x" }, {})).toEqual(["en: missing a"]);
  expect(findProblems({ a: " " }, { a: "x" })).toEqual(["ar: empty a"]);
  expect(findProblems({ a: "{n, number}" }, { a: "x" })).toHaveLength(1);
  expect(findProblems({ a: "{n, plural, other {# كتاب}}" }, { a: "x" })).toHaveLength(1);
  expect(findProblems({ a: "{n, number, integer}" }, { a: "x" })).toEqual([]);
});
