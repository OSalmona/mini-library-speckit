import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";

type Tx = Prisma.TransactionClient;

/** The number in a copy ID. Text order would put C-1000000 before C-999999. */
const byNumber = (a: { code: string }, b: { code: string }) =>
  Number(a.code.slice(2)) - Number(b.code.slice(2));

/** The database gives each copy its ID. */
export async function createCopies(bookId: string, count: number, tx: Tx = db): Promise<string[]> {
  if (count === 0) return [];
  const copies = await tx.copy.createManyAndReturn({
    data: Array.from({ length: count }, () => ({ bookId })),
    select: { code: true },
  });
  return copies.sort(byNumber).map(({ code }) => code);
}

/** Every copy of the book, retired ones included, by copy ID. */
export async function findCopiesWithStatus(bookId: string, tx: Tx = db) {
  const copies = await tx.copy.findMany({
    where: { bookId },
    select: {
      id: true,
      code: true,
      retiredAt: true,
      loans: { where: { returnedAt: null }, select: { id: true } },
    },
  });
  return copies.sort(byNumber).map(({ id, code, retiredAt, loans }) => ({
    id,
    code,
    retired: retiredAt !== null,
    onLoan: loans.length > 0,
  }));
}

export async function lockCopyForUpdate(
  id: string,
  tx: Tx,
): Promise<{ code: string; retired: boolean } | undefined> {
  const [row] = await tx.$queryRaw<{ code: string; retired: boolean }[]>`
    SELECT code, retired_at IS NOT NULL AS retired FROM copy WHERE id = ${id}::uuid FOR UPDATE`;
  return row;
}

/** Locks the copies that aren't retired, by ID (T210-R4), and returns their IDs. */
export async function lockCopiesOfBookForUpdate(bookId: string, tx: Tx): Promise<string[]> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM copy WHERE book_id = ${bookId}::uuid AND retired_at IS NULL
     ORDER BY id FOR UPDATE`;
  return rows.map(({ id }) => id);
}

/** True if any of these copies is on loan now. */
export async function hasActiveLoan(copyIds: string[], tx: Tx = db): Promise<boolean> {
  const loan = await tx.loan.findFirst({
    where: { copyId: { in: copyIds }, returnedAt: null },
    select: { id: true },
  });
  return loan !== null;
}

export async function retireCopies(ids: string[], tx: Tx = db): Promise<void> {
  await tx.copy.updateMany({ where: { id: { in: ids } }, data: { retiredAt: new Date() } });
}
