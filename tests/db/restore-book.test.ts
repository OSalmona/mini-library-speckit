import { afterAll, expect, test } from "vitest";
import { db } from "@/server/db";
import {
  addCopies,
  createBook,
  getManagedBook,
  listBooks,
  restoreBook,
  retireBook,
} from "@/server/services/books";
import { createBookRow, createLoan, librarian } from "../setup/books";

afterAll(() => db.$disconnect());

test("adding a retired book's ISBN offers it, and restoring brings it back (P007-AC8)", async () => {
  const { id, isbn, copies } = await createBookRow({ title: "Kept title" }, 3);
  const loan = await createLoan(copies[0]!.id, { returned: true });
  await retireBook(librarian, id);

  const typed = {
    title: "Typed title",
    authors: ["Typed"],
    isbn,
    categoryIds: [],
    newCategories: [],
    copies: 5,
  };
  expect(await createBook(librarian, typed)).toEqual({
    ok: false,
    error: "validation",
    fieldErrors: { isbn: ["books.isbnRetired"] },
    retiredBook: { id, title: "Kept title" },
  });
  expect(await getManagedBook(librarian, id)).toMatchObject({ title: "Kept title", retired: true });

  expect(await restoreBook(librarian, id)).toEqual({ ok: true, data: { bookId: id } });
  const { books } = await listBooks(librarian, { search: isbn, includeRetired: false, page: 1 });
  expect(books).toMatchObject([{ id, title: "Kept title", copies: 0, retired: false }]);
  expect(await db.loan.findUnique({ where: { id: loan.id } })).toEqual(loan);

  await addCopies(librarian, id, 2);
  const restored = (await getManagedBook(librarian, id))!;
  expect(restored.copies.map(({ status }) => status)).toEqual([
    "RETIRED",
    "RETIRED",
    "RETIRED",
    "AVAILABLE",
    "AVAILABLE",
  ]);
  expect(new Set(restored.copies.map(({ code }) => code)).size).toBe(5);
});

test("two librarians restore it once", async () => {
  const { id } = await createBookRow({ retiredAt: new Date() });
  const results = await Promise.all([restoreBook(librarian, id), restoreBook(librarian, id)]);
  expect(results.filter(({ ok }) => ok)).toHaveLength(1);
  expect(results.find(({ ok }) => !ok)).toEqual({ ok: false, error: "books.notRetired" });
});

test("refuses a book that isn't retired, or doesn't exist", async () => {
  const { id } = await createBookRow();
  expect(await restoreBook(librarian, id)).toEqual({ ok: false, error: "books.notRetired" });
  expect(await restoreBook(librarian, "3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d")).toEqual({
    ok: false,
    error: "books.notFound",
  });
});
