import { beforeEach, expect, test, vi } from "vitest";
import { updateBookAction } from "@/actions/books";
import { updateBook } from "@/server/services/books";
import {
  BOOK_ID,
  bookFields,
  cleanBook,
  form,
  requireLibrarian,
  revalidatePath,
} from "../setup/book-actions";
import { librarian } from "../setup/books";

vi.mock("next/navigation", () => import("../setup/book-actions"));
vi.mock("next/cache", () => import("../setup/book-actions"));
vi.mock("@/server/session", () => import("../setup/book-actions"));
vi.mock("@/server/services/books", () => ({ updateBook: vi.fn() }));

const submit = (changes: Record<string, string | string[]> = {}) =>
  updateBookAction(null, form({ ...bookFields, bookId: BOOK_ID, ...changes }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(updateBook).mockResolvedValue({ ok: true, data: { bookId: BOOK_ID } });
});

test("saves clean values and opens the book", async () => {
  expect(await submit()).toEqual({
    ok: true,
    data: { location: `/en/manage/books/${BOOK_ID}` },
  });
  expect(updateBook).toHaveBeenCalledExactlyOnceWith(librarian, BOOK_ID, cleanBook);
  expect(revalidatePath).toHaveBeenCalled();
});

test("checks for a librarian first", async () => {
  requireLibrarian.mockRejectedValueOnce(new Error("NEXT_NOT_FOUND"));
  await expect(submit()).rejects.toThrow("NEXT_NOT_FOUND");
  expect(updateBook).not.toHaveBeenCalled();
});

test("a bad book ID is a missing book, and bad fields are named", async () => {
  expect(await submit({ bookId: "x" })).toMatchObject({ ok: false, error: "books.notFound" });
  expect(await submit({ title: " " })).toMatchObject({
    ok: false,
    error: "validation",
    fieldErrors: { title: ["validation.required"] },
    values: { title: " ", isbn: bookFields.isbn },
  });
  expect(updateBook).not.toHaveBeenCalled();
});
