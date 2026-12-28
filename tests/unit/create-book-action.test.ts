import { beforeEach, expect, test, vi } from "vitest";
import { createBookAction } from "@/actions/books";
import { createBook } from "@/server/services/books";
import {
  BOOK_ID,
  bookFields,
  CATEGORY_IDS,
  cleanBook,
  form,
  redirect,
  requireLibrarian,
  revalidatePath,
} from "../setup/book-actions";
import { librarian } from "../setup/books";

vi.mock("next/navigation", () => import("../setup/book-actions"));
vi.mock("next/cache", () => import("../setup/book-actions"));
vi.mock("@/server/session", () => import("../setup/book-actions"));
vi.mock("@/server/services/books", () => ({ createBook: vi.fn() }));

const submit = (changes: Record<string, string | string[]> = {}) =>
  createBookAction(null, form({ ...bookFields, copies: "3", ...changes }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(createBook).mockResolvedValue({ ok: true, data: { bookId: BOOK_ID } });
});

test("passes clean values with every category, then opens the book", async () => {
  expect(await submit()).toEqual({
    ok: true,
    data: { location: `/en/manage/books/${BOOK_ID}` },
  });
  expect(requireLibrarian).toHaveBeenCalledExactlyOnceWith({
    locale: "en",
    returnTo: "/en/manage/books/new",
    extend: true,
  });
  expect(createBook).toHaveBeenCalledExactlyOnceWith(librarian, { ...cleanBook, copies: 3 });
  expect(revalidatePath).toHaveBeenCalled();
  expect(redirect).not.toHaveBeenCalled();
});

test("redirects without JavaScript", async () => {
  await submit({ scripted: "", locale: "ar" });
  expect(redirect).toHaveBeenCalledExactlyOnceWith(`/ar/manage/books/${BOOK_ID}`);
});

test("checks for a librarian before it reads anything else", async () => {
  requireLibrarian.mockRejectedValueOnce(new Error("NEXT_NOT_FOUND"));
  await expect(submit({ title: "" })).rejects.toThrow("NEXT_NOT_FOUND");
  expect(createBook).not.toHaveBeenCalled();
});

test("invalid input never reaches the service, and everything typed is returned", async () => {
  const result = await submit({ isbn: "123", copies: "101" });
  expect(result).toEqual({
    ok: false,
    error: "validation",
    fieldErrors: {
      isbn: ["validation.isbn.invalid"],
      copies: ["validation.copies.first"],
    },
    values: {
      ...bookFields,
      isbn: "123",
      copies: "101",
      categoryIds: CATEGORY_IDS.join(","),
    },
  });
  expect(createBook).not.toHaveBeenCalled();
  expect(revalidatePath).not.toHaveBeenCalled();
});

test("returns the service's errors with what was typed", async () => {
  const failure = {
    ok: false,
    error: "validation",
    fieldErrors: { isbn: ["books.isbnExists"] },
  } as const;
  vi.mocked(createBook).mockResolvedValue(structuredClone(failure) as never);
  expect(await submit()).toMatchObject({ ...failure, values: { title: " Dune " } });
});
