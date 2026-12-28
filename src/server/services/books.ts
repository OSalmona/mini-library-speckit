import "server-only";
import type { ActionResult } from "@/lib/action-result";
import type { BookInput, CreateBookInput } from "@/lib/schemas/books";
import { normaliseForSearch, toSearchTerm } from "@/lib/search-text";
import {
  type BookData,
  type BookListItem,
  countBooks,
  DuplicateIsbnError,
  ensureCategories,
  findBookById,
  findBookByIsbn,
  findBooksPage,
  findCategories,
  insertBook,
  lockBookForUpdate,
  replaceBookCategories,
  restoreBook as restoreRetiredBook,
  setBookRetired,
  updateBook as updateBookRow,
} from "@/server/repositories/books";
import {
  createCopies,
  findCopiesWithStatus,
  hasActiveLoan,
  lockCopiesOfBookForUpdate,
  lockCopyForUpdate,
  retireCopies,
} from "@/server/repositories/copies";
import { runInTransaction } from "@/server/repositories/transaction";
import type { CurrentUser } from "./auth";

// Catalogue management (P007). Pages and actions already require a librarian;
// each function checks again, so a new caller can't forget (P007-FR07).

const PAGE_SIZE = 50;

export type RetiredBook = { id: string; title: string };
export type CreateBookFailure = { retiredBook?: RetiredBook };
export type CopyStatus = "AVAILABLE" | "ON_LOAN" | "RETIRED";

const failure = (error: string) => ({ ok: false, error }) as const;
const isbnFailure = (key: string) => ({
  ok: false as const,
  error: "validation",
  fieldErrors: { isbn: [key] },
});

function assertLibrarian(actor: CurrentUser): void {
  if (actor.role !== "LIBRARIAN") throw new Error("Only a librarian can manage the catalogue.");
}

const toBookData = (input: BookInput): BookData => ({
  title: input.title,
  authors: input.authors,
  isbn: input.isbn,
  publicationYear: input.publicationYear ?? null,
  description: input.description ?? null,
  coverUrl: input.coverUrl ?? null,
  // One line each, so a search can't match across two of them.
  searchText: [input.title, ...input.authors, input.isbn].map(normaliseForSearch).join("\n"),
});

export async function listBooks(
  actor: CurrentUser,
  { search, includeRetired, page }: { search: string; includeRetired: boolean; page: number },
): Promise<{ books: BookListItem[]; total: number; page: number; pageCount: number }> {
  assertLibrarian(actor);
  const filter = { term: toSearchTerm(search), includeRetired };
  const total = await countBooks(filter);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const shown = Math.min(page, pageCount);
  const books = await findBooksPage(filter, {
    limit: PAGE_SIZE,
    offset: (shown - 1) * PAGE_SIZE,
  });
  return { books, total, page: shown, pageCount };
}

/** A book with its categories and every copy, or null. */
export async function getManagedBook(actor: CurrentUser, bookId: string) {
  assertLibrarian(actor);
  const [book, copies] = await Promise.all([findBookById(bookId), findCopiesWithStatus(bookId)]);
  if (!book) return null;
  const { id, title, authors, isbn, publicationYear, description, coverUrl, categories } = book;
  return {
    id,
    title,
    authors,
    isbn,
    publicationYear,
    description,
    coverUrl,
    categories,
    retired: book.retiredAt !== null,
    copies: copies.map(({ id, code, retired, onLoan }) => ({
      id,
      code,
      status: (retired ? "RETIRED" : onLoan ? "ON_LOAN" : "AVAILABLE") as CopyStatus,
    })),
  };
}

export type ManagedBook = NonNullable<Awaited<ReturnType<typeof getManagedBook>>>;

export async function listCategories(actor: CurrentUser) {
  assertLibrarian(actor);
  return findCategories();
}

/**
 * T5 in Engineering/database.md. If the ISBN belongs to a retired book, the
 * failure names it, so the form can offer to restore it (P007-FR17).
 */
export async function createBook(
  actor: CurrentUser,
  input: CreateBookInput,
): Promise<ActionResult<{ bookId: string }> & CreateBookFailure> {
  assertLibrarian(actor);
  const bookId = await runInTransaction(async (tx) => {
    const id = await insertBook(toBookData(input), tx);
    if (!id) return undefined;
    const added = await ensureCategories(input.newCategories, tx);
    await replaceBookCategories(id, [...input.categoryIds, ...added], tx);
    await createCopies(id, input.copies, tx);
    return id;
  });
  if (bookId) return { ok: true, data: { bookId } };

  const existing = await findBookByIsbn(input.isbn);
  return existing?.retiredAt
    ? {
        ...isbnFailure("books.isbnRetired"),
        retiredBook: { id: existing.id, title: existing.title },
      }
    : isbnFailure("books.isbnExists");
}

/** If two librarians save at once, the last save wins as a whole. */
export async function updateBook(
  actor: CurrentUser,
  bookId: string,
  input: BookInput,
): Promise<ActionResult<{ bookId: string }>> {
  assertLibrarian(actor);
  try {
    return await runInTransaction(async (tx) => {
      if (!(await lockBookForUpdate(bookId, tx))) return failure("books.notFound");
      await updateBookRow(bookId, toBookData(input), tx);
      const added = await ensureCategories(input.newCategories, tx);
      await replaceBookCategories(bookId, [...input.categoryIds, ...added], tx);
      return { ok: true, data: { bookId } } as const;
    });
  } catch (error) {
    if (error instanceof DuplicateIsbnError) return isbnFailure("books.isbnExists");
    throw error;
  }
}

/** T6: the lock stops copies being added to a book that is being retired. */
export async function addCopies(
  actor: CurrentUser,
  bookId: string,
  count: number,
): Promise<ActionResult<{ codes: string[] }>> {
  assertLibrarian(actor);
  return runInTransaction(async (tx) => {
    const book = await lockBookForUpdate(bookId, tx);
    if (!book) return failure("books.notFound");
    if (book.retired) return failure("books.retired");
    return { ok: true, data: { codes: await createCopies(bookId, count, tx) } } as const;
  });
}

/** T7: borrowing locks the same copy, so only one of the two can succeed. */
export async function retireCopy(
  actor: CurrentUser,
  copyId: string,
): Promise<ActionResult<{ code: string }>> {
  assertLibrarian(actor);
  return runInTransaction(async (tx) => {
    const copy = await lockCopyForUpdate(copyId, tx);
    if (!copy) return failure("books.notFound");
    if (copy.retired) return failure("books.copyRetired");
    if (await hasActiveLoan([copyId], tx)) return failure("books.copyOnLoan");
    await retireCopies([copyId], tx);
    return { ok: true, data: { code: copy.code } } as const;
  });
}

/** T8: the book and all of its copies, or nothing. */
export async function retireBook(
  actor: CurrentUser,
  bookId: string,
): Promise<ActionResult<{ bookId: string }>> {
  assertLibrarian(actor);
  return runInTransaction(async (tx) => {
    const book = await lockBookForUpdate(bookId, tx);
    if (!book) return failure("books.notFound");
    if (book.retired) return failure("books.retired");
    const copyIds = await lockCopiesOfBookForUpdate(bookId, tx);
    if (await hasActiveLoan(copyIds, tx)) return failure("books.hasLoans");
    await setBookRetired(bookId, tx);
    await retireCopies(copyIds, tx);
    return { ok: true, data: { bookId } } as const;
  });
}

/** Its copies stay retired, so it comes back with none (P007-D9). */
export async function restoreBook(
  actor: CurrentUser,
  bookId: string,
): Promise<ActionResult<{ bookId: string }>> {
  assertLibrarian(actor);
  if (await restoreRetiredBook(bookId)) return { ok: true, data: { bookId } };
  return failure((await findBookById(bookId)) ? "books.notRetired" : "books.notFound");
}
