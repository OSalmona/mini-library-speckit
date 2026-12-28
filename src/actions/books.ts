"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { type AppLocale, routing } from "@/i18n/routing";
import type { ActionResult, FormResult } from "@/lib/action-result";
import { bookSchema, copiesSchema, createBookSchema, idSchema } from "@/lib/schemas/books";
import { toFieldErrors } from "@/lib/schemas/errors";
import { navigationFields } from "@/lib/schemas/locale";
import {
  addCopies,
  createBook,
  type CreateBookFailure,
  restoreBook,
  retireBook,
  retireCopy,
  updateBook,
} from "@/server/services/books";
import { requireLibrarian } from "@/server/session";

type Next = { location: string };

const NOT_FOUND = { ok: false, error: "books.notFound" } as const;

const invalid = (error: z.ZodError) =>
  ({ ok: false, error: "validation", fieldErrors: toFieldErrors(error) }) as const;

/** Every action here is for LIBRARIANS only. `path` is where login comes back to. */
async function librarianFor(formData: FormData, path = "") {
  const locale = navigationFields.locale
    .catch(routing.defaultLocale)
    .parse(formData.get("locale"));
  const user = await requireLibrarian({
    locale,
    returnTo: `/${locale}/manage/books${path}`,
    extend: true,
  });
  return { user, locale };
}

/** The book fields. A category can appear several times, so `fromEntries` isn't enough. */
const bookValues = (formData: FormData) => ({
  ...Object.fromEntries(formData),
  categoryIds: formData.getAll("categoryIds"),
});

/** What was typed, to show again. The chosen categories are joined with commas. */
function typed(formData: FormData) {
  const names = [
    "title",
    "authors",
    "isbn",
    "newCategories",
    "publicationYear",
    "description",
    "coverUrl",
    "copies",
  ];
  const values: Record<string, string> = {
    categoryIds: formData.getAll("categoryIds").map(String).join(","),
  };
  for (const name of names) {
    const value = formData.get(name);
    if (typeof value === "string") values[name] = value;
  }
  return { values };
}

/** Shows new counts and copies on every page (T300-R8). */
const refresh = () => revalidatePath("/[locale]", "layout");

/** Opens a book's page: the browser does it when scripts run (see useFormAction). */
function openBook(bookId: string, locale: AppLocale, formData: FormData): FormResult<Next> {
  refresh();
  const location = `/${locale}/manage/books/${bookId}`;
  if (navigationFields.scripted.parse(formData.get("scripted") ?? undefined)) {
    return { ok: true, data: { location } };
  }
  redirect(location);
}

export async function createBookAction(
  _previous: FormResult<Next, CreateBookFailure> | null,
  formData: FormData,
): Promise<FormResult<Next, CreateBookFailure>> {
  const { user, locale } = await librarianFor(formData, "/new");
  const parsed = createBookSchema.safeParse(bookValues(formData));
  if (!parsed.success) return { ...invalid(parsed.error), ...typed(formData) };
  const result = await createBook(user, parsed.data);
  if (!result.ok) return { ...result, ...typed(formData) };
  return openBook(result.data.bookId, locale, formData);
}

export async function updateBookAction(
  _previous: FormResult<Next> | null,
  formData: FormData,
): Promise<FormResult<Next>> {
  const { user, locale } = await librarianFor(formData);
  const bookId = idSchema.safeParse(formData.get("bookId"));
  if (!bookId.success) return NOT_FOUND;
  const parsed = bookSchema.safeParse(bookValues(formData));
  if (!parsed.success) return { ...invalid(parsed.error), ...typed(formData) };
  const result = await updateBook(user, bookId.data, parsed.data);
  if (!result.ok) return { ...result, ...typed(formData) };
  return openBook(bookId.data, locale, formData);
}

export async function addCopiesAction(
  _previous: FormResult<{ count: number }> | null,
  formData: FormData,
): Promise<FormResult<{ count: number }>> {
  const { user } = await librarianFor(formData);
  const bookId = idSchema.safeParse(formData.get("bookId"));
  if (!bookId.success) return NOT_FOUND;
  const parsed = copiesSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ...invalid(parsed.error), values: { copies: String(formData.get("copies") ?? "") } };
  }
  const result = await addCopies(user, bookId.data, parsed.data.copies);
  if (!result.ok) return result;
  refresh();
  return { ok: true, data: { count: result.data.codes.length } };
}

/** A failure returns the copy's `copyId` in `values`, because one list has many forms. */
export async function retireCopyAction(
  _previous: FormResult<{ code: string }> | null,
  formData: FormData,
): Promise<FormResult<{ code: string }>> {
  const { user } = await librarianFor(formData);
  const copyId = idSchema.safeParse(formData.get("copyId"));
  if (!copyId.success) return NOT_FOUND;
  const result = await retireCopy(user, copyId.data);
  if (!result.ok) return { ...result, values: { copyId: copyId.data } };
  refresh();
  return result;
}

export async function retireBookAction(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const { user } = await librarianFor(formData);
  const bookId = idSchema.safeParse(formData.get("bookId"));
  if (!bookId.success) return NOT_FOUND;
  const result = await retireBook(user, bookId.data);
  if (!result.ok) return result;
  refresh();
  return { ok: true, data: undefined };
}

export async function restoreBookAction(
  _previous: FormResult<Next> | null,
  formData: FormData,
): Promise<FormResult<Next>> {
  const { user, locale } = await librarianFor(formData);
  const bookId = idSchema.safeParse(formData.get("bookId"));
  if (!bookId.success) return NOT_FOUND;
  const result = await restoreBook(user, bookId.data);
  if (!result.ok) return result;
  return openBook(bookId.data, locale, formData);
}
