import { afterAll, expect, test } from "vitest";
import { db } from "@/server/db";
import { addCopies, getManagedBook } from "@/server/services/books";
import { createBookRow, librarian } from "../setup/books";

afterAll(() => db.$disconnect());

const codes = async (bookId: string) =>
  (await getManagedBook(librarian, bookId))!.copies.map(({ code }) => code);

test("adds new IDs and keeps the existing ones (P007-FR03)", async () => {
  const { id } = await createBookRow({}, 3);
  const before = await codes(id);
  const result = await addCopies(librarian, id, 2);
  const after = await codes(id);
  expect(result).toEqual({ ok: true, data: { codes: after.slice(3) } });
  expect(after.slice(0, 3)).toEqual(before);
  expect(new Set(after).size).toBe(5);
});

test("copies added at the same moment are all kept", async () => {
  const { id } = await createBookRow();
  await Promise.all(Array.from({ length: 10 }, () => addCopies(librarian, id, 3)));
  expect(new Set(await codes(id)).size).toBe(30);
});

test("refuses a retired or unknown book", async () => {
  const { id } = await createBookRow({ retiredAt: new Date() });
  expect(await addCopies(librarian, id, 1)).toEqual({ ok: false, error: "books.retired" });
  expect(await codes(id)).toEqual([]);
  expect(await addCopies(librarian, "3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d", 1)).toEqual({
    ok: false,
    error: "books.notFound",
  });
});
