import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { db } from "@/server/db";
import { listBooks } from "@/server/services/books";
import { createBookRow, createLoan, librarian } from "../setup/books";

// A word that only this file's books have.
const TAG = "zqlist";
const list = (search: string, options = {}) =>
  listBooks(librarian, { search, includeRetired: false, page: 1, ...options });
const titles = async (search: string, options = {}) =>
  (await list(search, options)).books.map(({ title }) => title);

beforeAll(async () => {
  const dune = await createBookRow(
    { title: `${TAG} Dune`, authors: ["Frank Zqherbert", "أحمد زقلي"], isbn: "9780306406157" },
    4,
  );
  await createLoan(dune.copies[0]!.id);
  await createLoan(dune.copies[1]!.id, { returned: true });
  await db.copy.update({ where: { id: dune.copies[2]!.id }, data: { retiredAt: new Date() } });
  await createBookRow({ title: `${TAG} مكتبة إبراهيم` });
  await createBookRow({ title: `${TAG} 100% a_b\\c` });
  await createBookRow({ title: `${TAG} Retired`, retiredAt: new Date() }, 1);
});
afterAll(() => db.$disconnect());

test("shows the details, copies and copies on loan", async () => {
  const { books, total, page, pageCount } = await list(`${TAG} dune`);
  expect(books).toEqual([
    {
      id: expect.any(String),
      title: `${TAG} Dune`,
      authors: ["Frank Zqherbert", "أحمد زقلي"],
      isbn: "9780306406157",
      retired: false,
      copies: 3,
      onLoan: 1,
    },
  ]);
  expect({ total, page, pageCount }).toEqual({ total: 1, page: 1, pageCount: 1 });
});

describe("finds a book by", () => {
  test.each([
    ["part of its title", `${TAG} DU`],
    ["part of an author", "k zqherb"],
    ["another Arabic spelling", "احمد زقلى"],
    ["part of its ISBN", "0306-4061"],
    ["its ISBN with dashes", "978-0-306-40615-7"],
    ["its ISBN-10", "0306406152"],
    ["its ISBN in Arabic-Indic digits", "٩٧٨٠٣٠٦٤٠٦١٥٧"],
  ])("%s", async (_, search) => {
    expect(await titles(search)).toEqual([`${TAG} Dune`]);
  });
});

test("Arabic variants match in both directions (P003-D7)", async () => {
  for (const search of ["مكتبه ابراهيم", "مَكتبة إبراهيم"]) {
    expect(await titles(`${TAG} ${search}`)).toEqual([`${TAG} مكتبة إبراهيم`]);
  }
});

test("%, _ and \\ are ordinary characters", async () => {
  const title = `${TAG} 100% a_b\\c`;
  expect(await titles("0% a_b\\c")).toEqual([title]);
  expect(await titles(`${TAG}%dune`)).toEqual([]);
  expect(await titles(`${TAG} d_ne`)).toEqual([]);
  expect(await titles("'; DROP TABLE book; --")).toEqual([]);
});

test("retired books are hidden unless asked for", async () => {
  expect(await titles(`${TAG} retired`)).toEqual([]);
  const { books } = await list(`${TAG} retired`, { includeRetired: true });
  expect(books).toMatchObject([{ title: `${TAG} Retired`, retired: true }]);
});

test("shows 50 books a page, by title, and the last page for a page past the end", async () => {
  const name = (n: number) => `zqpage ${String(n).padStart(3, "0")}`;
  for (let n = 1; n <= 53; n++) await createBookRow({ title: name(n) });
  const first = await list("zqpage");
  expect(first).toMatchObject({ total: 53, page: 1, pageCount: 2 });
  expect(first.books.map(({ title }) => title)).toEqual(
    Array.from({ length: 50 }, (_, n) => name(n + 1)),
  );
  expect(await titles("zqpage", { page: 2 })).toEqual([name(51), name(52), name(53)]);
  expect(await list("zqpage", { page: 1e15 })).toMatchObject({ page: 2, total: 53 });
  expect(await list("zq-nothing", { page: 4 })).toEqual({
    books: [],
    total: 0,
    page: 1,
    pageCount: 1,
  });
});
