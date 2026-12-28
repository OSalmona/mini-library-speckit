import { beforeEach, expect, test, vi } from "vitest";
import { createBookAction, restoreBookAction } from "@/actions/books";
import { createBook, restoreBook } from "@/server/services/books";
import {
  BOOK_ID,
  bookFields,
  form,
  requireLibrarian,
  revalidatePath,
} from "../setup/book-actions";
import { librarian } from "../setup/books";

vi.mock("next/navigation", () => import("../setup/book-actions"));
vi.mock("next/cache", () => import("../setup/book-actions"));
vi.mock("@/server/session", () => import("../setup/book-actions"));
vi.mock("@/server/services/books", () => ({ createBook: vi.fn(), restoreBook: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(restoreBook).mockResolvedValue({ ok: true, data: { bookId: BOOK_ID } });
});

test("restores and opens the book", async () => {
  expect(await restoreBookAction(null, form({ bookId: BOOK_ID }))).toEqual({
    ok: true,
    data: { location: `/en/manage/books/${BOOK_ID}` },
  });
  expect(restoreBook).toHaveBeenCalledExactlyOnceWith(librarian, BOOK_ID);
  expect(revalidatePath).toHaveBeenCalled();
});

test("returns a refusal, and never runs without a librarian or a valid ID", async () => {
  vi.mocked(restoreBook).mockResolvedValue({ ok: false, error: "books.notRetired" });
  expect(await restoreBookAction(null, form({ bookId: BOOK_ID }))).toEqual({
    ok: false,
    error: "books.notRetired",
  });
  vi.mocked(restoreBook).mockClear();
  expect(await restoreBookAction(null, form({ bookId: "x" }))).toEqual({
    ok: false,
    error: "books.notFound",
  });
  requireLibrarian.mockRejectedValueOnce(new Error("NEXT_NOT_FOUND"));
  await expect(restoreBookAction(null, form({ bookId: BOOK_ID }))).rejects.toThrow();
  expect(restoreBook).not.toHaveBeenCalled();
});

test("adding a retired book's ISBN passes on the offer", async () => {
  const failure = {
    ok: false as const,
    error: "validation",
    fieldErrors: { isbn: ["books.isbnRetired"] },
    retiredBook: { id: BOOK_ID, title: "Dune" },
  };
  vi.mocked(createBook).mockResolvedValue(failure);
  expect(await createBookAction(null, form({ ...bookFields, copies: "1" }))).toMatchObject(failure);
});
