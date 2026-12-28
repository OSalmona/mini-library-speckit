import { afterAll, expect, test } from "vitest";
import { db } from "@/server/db";
import { createBook, getManagedBook, listBooks, updateBook } from "@/server/services/books";
import { createBookRow, createLoan, librarian, newIsbn } from "../setup/books";

afterAll(() => db.$disconnect());

const details = (changes = {}) => ({
  title: "Before",
  authors: ["Old Author"],
  isbn: newIsbn(),
  categoryIds: [] as string[],
  newCategories: [] as string[],
  ...changes,
});
const UNKNOWN = "3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";

test("changes every detail, replaces the categories and updates the search", async () => {
  const [kept, dropped, added] = ["Kept", "Dropped", "Added"].map((n) => `${n} ${newIsbn()}`);
  const created = await createBook(
    librarian,
    details({
      newCategories: [kept, dropped],
      description: "Old",
      publicationYear: 1990,
      coverUrl: "https://example.com/a.jpg",
      copies: 2,
    }) as Parameters<typeof createBook>[1],
  );
  if (!created.ok) throw new Error(created.error);
  const { bookId } = created.data;
  const before = (await getManagedBook(librarian, bookId))!;
  const keptId = before.categories.find(({ name }) => name === kept)!.id;

  const input = details({
    title: "أفتر",
    authors: ["New Author"],
    categoryIds: [keptId],
    newCategories: [added],
  });
  expect(await updateBook(librarian, bookId, input)).toEqual({ ok: true, data: { bookId } });

  const after = (await getManagedBook(librarian, bookId))!;
  expect(after).toMatchObject({
    title: "أفتر",
    authors: ["New Author"],
    isbn: input.isbn,
    publicationYear: null,
    description: null,
    coverUrl: null,
  });
  expect(after.categories.map(({ name }) => name).sort()).toEqual([added, kept].sort());
  expect(after.copies).toEqual(before.copies);

  const find = async (search: string) =>
    (await listBooks(librarian, { search, includeRetired: false, page: 1 })).total;
  expect(await find(input.isbn)).toBe(1);
  expect(await find(before.isbn)).toBe(0);
});

test.each([
  ["an active", null],
  ["a retired", new Date()],
])("rejects the ISBN of %s book, and changes nothing", async (_, retiredAt) => {
  const other = await createBookRow({ retiredAt });
  const book = await createBookRow({ title: "Same" });
  expect(await updateBook(librarian, book.id, details({ isbn: other.isbn }))).toEqual({
    ok: false,
    error: "validation",
    fieldErrors: { isbn: ["books.isbnExists"] },
  });
  expect(await db.book.findUnique({ where: { id: book.id } })).toMatchObject({ title: "Same" });
});

test("keeps its own ISBN, its loans, and a retired book's state", async () => {
  const { id, isbn, copies } = await createBookRow({ retiredAt: new Date() }, 1);
  const loan = await createLoan(copies[0]!.id);
  expect((await updateBook(librarian, id, details({ isbn }))).ok).toBe(true);
  expect(await getManagedBook(librarian, id)).toMatchObject({ title: "Before", retired: true });
  expect(await db.loan.findUnique({ where: { id: loan.id } })).toEqual(loan);
});

test("when two save at once, one version wins as a whole", async () => {
  const { id, isbn } = await createBookRow();
  const versions = ["One", "Two"].map((name) =>
    details({ isbn, title: name, authors: [name], newCategories: [`${name} ${isbn}`] }),
  );
  const results = await Promise.all(versions.map((version) => updateBook(librarian, id, version)));
  expect(results.every(({ ok }) => ok)).toBe(true);
  const book = (await getManagedBook(librarian, id))!;
  expect(book.authors).toEqual([book.title]);
  expect(book.categories.map(({ name }) => name)).toEqual([`${book.title} ${isbn}`]);
});

test("an unknown book is reported", async () => {
  expect(await updateBook(librarian, UNKNOWN, details())).toEqual({
    ok: false,
    error: "books.notFound",
  });
});
