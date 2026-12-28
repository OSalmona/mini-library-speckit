import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";

type Tx = Prisma.TransactionClient;

/** What a librarian enters, ready to store. */
export type BookData = {
  title: string;
  authors: string[];
  isbn: string;
  publicationYear: number | null;
  description: string | null;
  coverUrl: string | null;
  searchText: string;
};

/** Another book has this ISBN. The transaction it came from is undone. */
export class DuplicateIsbnError extends Error {}

/** Returns nothing if a book already has this ISBN (specs/003 research R2). */
export async function insertBook(data: BookData, tx: Tx = db): Promise<string | undefined> {
  // ON CONFLICT DO NOTHING, which waits for another insert of the same ISBN.
  const [book] = await tx.book.createManyAndReturn({
    data: [data],
    skipDuplicates: true,
    select: { id: true },
  });
  return book?.id;
}

export async function updateBook(id: string, data: BookData, tx: Tx = db): Promise<void> {
  try {
    await tx.book.update({ where: { id }, data, select: { id: true } });
  } catch (error) {
    // The ISBN is the only unique value here.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new DuplicateIsbnError("The ISBN is taken.", { cause: error });
    }
    throw error;
  }
}

export async function findBookById(id: string, tx: Tx = db) {
  const book = await tx.book.findUnique({
    where: { id },
    omit: { searchText: true },
    include: { categories: { select: { category: true }, orderBy: { category: { name: "asc" } } } },
  });
  return book && { ...book, categories: book.categories.map(({ category }) => category) };
}

export async function findBookByIsbn(isbn: string, tx: Tx = db) {
  return tx.book.findUnique({ where: { isbn }, select: { id: true, title: true, retiredAt: true } });
}

export async function lockBookForUpdate(
  id: string,
  tx: Tx,
): Promise<{ retired: boolean } | undefined> {
  const [row] = await tx.$queryRaw<{ retired: boolean }[]>`
    SELECT retired_at IS NOT NULL AS retired FROM book WHERE id = ${id}::uuid FOR UPDATE`;
  return row;
}

export async function setBookRetired(id: string, tx: Tx = db): Promise<void> {
  await tx.book.update({ where: { id }, data: { retiredAt: new Date() }, select: { id: true } });
}

/** One conditional statement (T210-R5). False if the book isn't retired or doesn't exist. */
export async function restoreBook(id: string, tx: Tx = db): Promise<boolean> {
  const { count } = await tx.book.updateMany({
    where: { id, retiredAt: { not: null } },
    data: { retiredAt: null },
  });
  return count > 0;
}

// --- The librarian's list ---

export type BookFilter = {
  /** Already normalised, as `search_text` is. Empty matches every book. */
  term: string;
  includeRetired: boolean;
};

export type BookListItem = {
  id: string;
  title: string;
  authors: string[];
  isbn: string;
  retired: boolean;
  copies: number;
  onLoan: number;
};

function matching({ term, includeRetired }: BookFilter) {
  const conditions = [
    // Written the way the partial index is, so it can be used (T200-R10).
    ...(includeRetired ? [] : [Prisma.sql`retired_at IS NULL`]),
    ...(term ? [Prisma.sql`search_text LIKE ${`%${term.replace(/[\\%_]/g, "\\$&")}%`}`] : []),
  ];
  return conditions.length > 0
    ? Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`
    : Prisma.empty;
}

export async function countBooks(filter: BookFilter, tx: Tx = db): Promise<number> {
  const [row] = await tx.$queryRaw<{ count: number }[]>`
    SELECT count(*)::int AS count FROM book ${matching(filter)}`;
  return row!.count;
}

/** Sorted by title. Copies are counted only for the books on the page. */
export async function findBooksPage(
  filter: BookFilter,
  { limit, offset }: { limit: number; offset: number },
  tx: Tx = db,
): Promise<BookListItem[]> {
  return tx.$queryRaw<BookListItem[]>`
    SELECT page.id, page.title, page.authors, page.isbn, page.retired,
           counts.copies, counts.on_loan AS "onLoan"
      FROM (SELECT id, title, authors, isbn, retired_at IS NOT NULL AS retired
              FROM book ${matching(filter)}
             ORDER BY title, id
             LIMIT ${limit}::int OFFSET ${offset}::int) AS page
     CROSS JOIN LATERAL (
           SELECT count(*)::int AS copies, count(loan.id)::int AS on_loan
             FROM copy
             LEFT JOIN loan ON loan.copy_id = copy.id AND loan.returned_at IS NULL
            WHERE copy.book_id = page.id AND copy.retired_at IS NULL) AS counts
     ORDER BY page.title, page.id`;
}

// --- Categories ---

export async function findCategories(tx: Tx = db): Promise<{ id: string; name: string }[]> {
  return tx.category.findMany({ orderBy: { name: "asc" } });
}

/** Creates the missing categories and returns the IDs of all of them. */
export async function ensureCategories(names: string[], tx: Tx = db): Promise<string[]> {
  if (names.length === 0) return [];
  // Always in one order, so two librarians can't block each other (specs/003 research R6).
  const sorted = names.toSorted((a, b) => {
    const [x, y] = [a.toLowerCase(), b.toLowerCase()];
    return x < y ? -1 : x > y ? 1 : 0;
  });
  await tx.category.createMany({
    data: sorted.map((name) => ({ name })),
    skipDuplicates: true,
  });
  const rows = await tx.category.findMany({ where: { name: { in: names } }, select: { id: true } });
  return rows.map(({ id }) => id);
}

/** Links the book to exactly these categories. Unknown IDs are ignored. */
export async function replaceBookCategories(
  bookId: string,
  categoryIds: string[],
  tx: Tx = db,
): Promise<void> {
  const known = await tx.category.findMany({
    where: { id: { in: categoryIds } },
    select: { id: true },
  });
  await tx.bookCategory.deleteMany({ where: { bookId } });
  await tx.bookCategory.createMany({ data: known.map(({ id }) => ({ bookId, categoryId: id })) });
}
