import { afterAll, describe, expect, test } from "vitest";
import { db } from "@/server/db";
import { createBook, getManagedBook, listCategories } from "@/server/services/books";
import { createBookRow, librarian, member, newIsbn } from "../setup/books";

afterAll(() => db.$disconnect());

const details = (changes = {}) => ({
  title: "Dune",
  authors: ["Frank Herbert"],
  isbn: newIsbn(),
  categoryIds: [] as string[],
  newCategories: [] as string[],
  copies: 0,
  ...changes,
});
async function add(changes = {}) {
  const result = await createBook(librarian, details(changes));
  if (!result.ok) throw new Error(result.error);
  return (await getManagedBook(librarian, result.data.bookId))!;
}
const times = <T>(count: number, fn: (n: number) => Promise<T>) =>
  Promise.all(Array.from({ length: count }, (_, n) => fn(n)));

test("saves every detail, and 3 copies with different IDs (P007-FR01, FR03)", async () => {
  const input = details({
    title: "ألف ليلة",
    authors: ["أحمد علي", "Mona Ali"],
    newCategories: [`New ${newIsbn()}`],
    publicationYear: 1990,
    description: "One\nTwo",
    coverUrl: "https://example.com/a.jpg",
    copies: 3,
  });
  const book = await add(input);
  expect(book).toMatchObject({
    title: input.title,
    authors: input.authors,
    isbn: input.isbn,
    publicationYear: 1990,
    description: "One\nTwo",
    coverUrl: "https://example.com/a.jpg",
    retired: false,
  });
  expect(book.categories.map(({ name }) => name)).toEqual(input.newCategories);
  expect(new Set(book.copies.map(({ code }) => code)).size).toBe(3);
  expect(book.copies.every(({ status }) => status === "AVAILABLE")).toBe(true);

  const { searchText } = await db.book.findUniqueOrThrow({ where: { id: book.id } });
  expect(searchText).toBe(`الف ليله\nاحمد علي\nmona ali\n${input.isbn}`);
});

test.each([0, 100])("accepts %i copies", async (copies) => {
  expect((await add({ copies })).copies).toHaveLength(copies);
});

test("rejects an ISBN that is in the catalogue (P007-AC2)", async () => {
  const { isbn } = await add();
  expect(await createBook(librarian, details({ isbn, title: "Other" }))).toEqual({
    ok: false,
    error: "validation",
    fieldErrors: { isbn: ["books.isbnExists"] },
  });
  expect(await db.book.count({ where: { isbn } })).toBe(1);
});

describe("categories", () => {
  test("new ones are created once and can be used again", async () => {
    const name = `Science ${newIsbn()}`;
    const first = await add({ newCategories: [name] });
    const id = first.categories[0]!.id;
    expect(await listCategories(librarian)).toContainEqual({ id, name });

    // Typed again in other letters, and also chosen from the list
    const second = await add({ categoryIds: [id], newCategories: [name.toUpperCase()] });
    expect(second.categories).toEqual([{ id, name }]);
  });

  test("an unknown one is ignored", async () => {
    const book = await add({ categoryIds: ["3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d"] });
    expect(book.categories).toEqual([]);
  });
});

test("20 librarians adding one ISBN make one book (SC-002)", { timeout: 30_000 }, async () => {
  const isbn = newIsbn();
  const results = await times(20, () => createBook(librarian, details({ isbn, copies: 2 })));
  expect(results.filter(({ ok }) => ok)).toHaveLength(1);
  for (const result of results) {
    if (!result.ok) expect(result.fieldErrors).toEqual({ isbn: ["books.isbnExists"] });
  }
  expect(await db.copy.count({ where: { book: { isbn } } })).toBe(2);
});

test("20 books sharing new categories don't collide", { timeout: 30_000 }, async () => {
  const names = ["b", "a", "C", "d"].map((name) => `${name} ${newIsbn()}`);
  const books = await times(20, (n) =>
    add({ newCategories: n % 2 ? names : names.toReversed() }),
  );
  for (const { categories } of books) expect(categories).toHaveLength(4);
  expect(await db.category.count({ where: { name: { in: names } } })).toBe(4);
});

test("a failure in the middle saves nothing", async () => {
  const name = `Lost ${newIsbn()}`;
  // The database refuses an empty category, after the book was inserted.
  const input = details({ newCategories: [name, ""], copies: 1 });
  await expect(createBook(librarian, input)).rejects.toThrow();
  expect(await db.book.count({ where: { isbn: input.isbn } })).toBe(0);
  expect(await db.category.count({ where: { name } })).toBe(0);
});

test("only a librarian can add or read (P007-FR07)", async () => {
  const input = details();
  const { id } = await createBookRow();
  await expect(createBook(member, input)).rejects.toThrow(/librarian/);
  await expect(getManagedBook(member, id)).rejects.toThrow(/librarian/);
  expect(await db.book.count({ where: { isbn: input.isbn } })).toBe(0);
});

test("an unknown book is null", async () => {
  expect(await getManagedBook(librarian, "3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d")).toBeNull();
});
