import { vi } from "vitest";
import { librarian } from "./books";

// Shared by the tests of src/actions/books.ts, which use this file in place of
// next/navigation, next/cache and @/server/session.

export const BOOK_ID = "3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
export const CATEGORY_IDS = [
  "11111111-1111-4111-8111-111111111111",
  "22222222-2222-4222-8222-222222222222",
];

export const requireLibrarian = vi.fn(async (access: object) => (void access, librarian));
export const redirect = vi.fn();
export const revalidatePath = vi.fn();

export function form(fields: Record<string, string | string[]>) {
  const formData = new FormData();
  for (const [name, value] of Object.entries({ locale: "en", scripted: "1", ...fields })) {
    for (const item of [value].flat()) formData.append(name, item);
  }
  return formData;
}

export const bookFields = {
  title: " Dune ",
  authors: "Frank Herbert",
  isbn: "978-0-306-40615-7",
  categoryIds: CATEGORY_IDS,
  newCategories: "Science",
  publicationYear: "",
  description: "",
  coverUrl: "",
};

export const cleanBook = {
  title: "Dune",
  authors: ["Frank Herbert"],
  isbn: "9780306406157",
  categoryIds: CATEGORY_IDS,
  newCategories: ["Science"],
};
