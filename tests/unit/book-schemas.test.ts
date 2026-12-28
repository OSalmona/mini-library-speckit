import { describe, expect, test } from "vitest";
import {
  bookListParams,
  bookSchema,
  copiesSchema,
  createBookSchema,
  idSchema,
} from "@/lib/schemas/books";
import { toFieldErrors } from "@/lib/schemas/errors";

const ID = "3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
const valid = {
  title: " Dune ",
  authors: "Frank Herbert",
  isbn: "978-0-306-40615-7",
  categoryIds: [] as string[],
  newCategories: "",
  publicationYear: "",
  description: "",
  coverUrl: "",
};
const parse = (changes: object = {}) => bookSchema.safeParse({ ...valid, ...changes });
function errors(changes: object) {
  const result = parse(changes);
  return result.success ? {} : toFieldErrors(result.error);
}
const nextYear =
  Number(new Intl.DateTimeFormat("en", { timeZone: "Africa/Cairo", year: "numeric" }).format()) + 1;

test("cleans every field, and leaves out empty optional ones", () => {
  expect(parse().data).toEqual({
    title: "Dune",
    authors: ["Frank Herbert"],
    isbn: "9780306406157",
    categoryIds: [],
    newCategories: [],
    publicationYear: undefined,
    description: undefined,
    coverUrl: undefined,
  });
  expect(
    parse({
      authors: " Mona  Ali \r\n\r\nأحمد علي\nMona Ali\n",
      categoryIds: [ID, ID],
      newCategories: "Science\nscience \nعلوم",
      publicationYear: "١٩٦٥",
      description: " one\r\ntwo ",
      coverUrl: " https://example.com/a b.jpg ",
    }).data,
  ).toMatchObject({
    authors: ["Mona Ali", "أحمد علي"],
    categoryIds: [ID],
    newCategories: ["Science", "علوم"],
    publicationYear: 1965,
    description: "one\ntwo",
    coverUrl: "https://example.com/a%20b.jpg",
  });
});

describe("rejects", () => {
  test("missing required fields, all at once", () => {
    expect(errors({ title: " ", authors: "\n \n", isbn: "" })).toEqual({
      title: ["validation.required"],
      authors: ["validation.required"],
      isbn: ["validation.required"],
    });
  });

  const lines = (count: number) => Array.from({ length: count }, (_, n) => `Name ${n}`).join("\n");
  test.each([
    ["title", "x".repeat(301), "validation.title.tooLong"],
    ["authors", "x".repeat(101), "validation.names.tooLong"],
    ["authors", lines(21), "validation.names.tooMany"],
    ["isbn", "9780306406158", "validation.isbn.invalid"],
    ["categoryIds", ["not-an-id"], "validation.category.invalid"],
    ["newCategories", "x".repeat(101), "validation.names.tooLong"],
    ["newCategories", lines(21), "validation.names.tooMany"],
    ["publicationYear", "999", "validation.year.invalid"],
    ["publicationYear", String(nextYear + 1), "validation.year.invalid"],
    ["publicationYear", "19.5", "validation.year.invalid"],
    ["publicationYear", "-1965", "validation.year.invalid"],
    ["description", "x".repeat(5001), "validation.description.tooLong"],
    ["coverUrl", "http://example.com/a.jpg", "validation.coverUrl.invalid"],
    ["coverUrl", "javascript:alert(1)", "validation.coverUrl.invalid"],
    ["coverUrl", "data:image/png;base64,AAAA", "validation.coverUrl.invalid"],
    ["coverUrl", "cover.jpg", "validation.coverUrl.invalid"],
    ["coverUrl", `https://example.com/${"x".repeat(2048)}`, "validation.coverUrl.invalid"],
  ])("%s: %.30s", (name, value, error) => {
    expect(Object.values(errors({ [name]: value })).flat()).toEqual([error]);
  });

  test("more than 20 categories in all", () => {
    expect(errors({ categoryIds: [ID], newCategories: lines(20) })).toEqual({
      newCategories: ["validation.names.tooMany"],
    });
  });
});

test("accepts values at the limits", () => {
  expect(errors({ title: "x".repeat(300), description: "x".repeat(5000) })).toEqual({});
  expect(errors({ publicationYear: "1000" })).toEqual({});
  expect(errors({ publicationYear: String(nextYear) })).toEqual({});
});

test("a new book has 0 to 100 copies, and 1 to 100 can be added later", () => {
  const first = (copies: string) => createBookSchema.safeParse({ ...valid, copies });
  const more = (copies: string) => copiesSchema.safeParse({ copies });
  expect(first("0").data?.copies).toBe(0);
  expect(first("١٠٠").data?.copies).toBe(100);
  expect(more("1").data?.copies).toBe(1);
  expect(more(" ١٢ ").data?.copies).toBe(12);
  for (const bad of ["101", "-1", "1.5", "two", "1e2"]) {
    expect(toFieldErrors(first(bad).error!)).toEqual({ copies: ["validation.copies.first"] });
    expect(toFieldErrors(more(bad).error!)).toEqual({ copies: ["validation.copies.more"] });
  }
  expect(more("0").success).toBe(false);
  expect(more("").success).toBe(false);
});

test("the list's address falls back to defaults", () => {
  expect(bookListParams.parse({})).toEqual({ q: "", retired: false, page: 1 });
  expect(bookListParams.parse({ q: " dune ", retired: "1", page: "3" })).toEqual({
    q: "dune",
    retired: true,
    page: 3,
  });
  expect(
    bookListParams.parse({ q: ["a", "b"], retired: "yes", page: "-2" }),
  ).toEqual({ q: "", retired: false, page: 1 });
  expect(bookListParams.parse({ page: "1.5" }).page).toBe(1);
});

test("an id is a UUID", () => {
  expect(idSchema.safeParse(ID).success).toBe(true);
  expect(idSchema.safeParse("new").success).toBe(false);
});
