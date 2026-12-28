import { randomInt } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import type { CurrentUser } from "@/server/services/auth";
import { createAccount } from "./accounts";

/** A valid ISBN-13 that no other test uses. */
export function newIsbn(): string {
  const digits = `978${String(randomInt(1e9)).padStart(9, "0")}`;
  const sum = [...digits].reduce((total, d, i) => total + Number(d) * (i % 2 ? 3 : 1), 0);
  return digits + ((10 - (sum % 10)) % 10);
}

/** Creates a book directly in the database, with this many copies. */
export async function createBookRow(
  changes: Partial<Prisma.BookUncheckedCreateInput> = {},
  copies = 0,
) {
  const { db } = await import("@/server/db");
  const { normaliseForSearch } = await import("@/lib/search-text");
  const isbn = changes.isbn ?? newIsbn();
  const title = changes.title ?? "Test book";
  const authors = (changes.authors as string[] | undefined) ?? ["Test Author"];
  return db.book.create({
    data: {
      isbn,
      title,
      authors,
      searchText: [title, ...authors, isbn].map(normaliseForSearch).join("\n"),
      copies: { create: Array.from({ length: copies }, () => ({})) },
      ...changes,
    },
    include: { copies: { orderBy: { code: "asc" } } },
  });
}

/** Puts a copy on loan, or adds a loan that has ended. */
export async function createLoan(copyId: string, { returned = false } = {}) {
  const { db } = await import("@/server/db");
  const { id: memberId } = await createAccount();
  return db.loan.create({
    data: {
      memberId,
      copyId,
      dueDate: new Date("2027-01-01"),
      ...(returned && {
        status: "RETURNED" as const,
        returnedAt: new Date(),
        returnedById: memberId,
      }),
    },
  });
}

const user = {
  id: "test",
  name: "Test",
  email: "test@example.com",
  emailVerified: true,
  locale: "en",
} as const;

/** The logged-in user that services receive. */
export const librarian: CurrentUser = { ...user, role: "LIBRARIAN" };
export const member: CurrentUser = { ...user, role: "MEMBER" };
