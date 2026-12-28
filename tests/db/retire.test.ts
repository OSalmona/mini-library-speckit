import { afterAll, describe, expect, test } from "vitest";
import { db } from "@/server/db";
import { runInTransaction } from "@/server/repositories/transaction";
import { addCopies, getManagedBook, retireBook, retireCopy } from "@/server/services/books";
import { createAccount } from "../setup/accounts";
import { createBookRow, createLoan, librarian } from "../setup/books";

afterAll(() => db.$disconnect());

const UNKNOWN = "3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
const refused = (error: string) => ({ ok: false, error });
const statuses = async (bookId: string) =>
  (await getManagedBook(librarian, bookId))!.copies.map(({ status }) => status);

describe("a copy", () => {
  test("is retired once, for good (P007-FR05)", async () => {
    const { id, copies } = await createBookRow({}, 2);
    const [first] = copies;
    expect(await retireCopy(librarian, first!.id)).toEqual({
      ok: true,
      data: { code: first!.code },
    });
    expect(await statuses(id)).toEqual(["RETIRED", "AVAILABLE"]);
    const { retiredAt } = await db.copy.findUniqueOrThrow({ where: { id: first!.id } });
    expect(await retireCopy(librarian, first!.id)).toEqual(refused("books.copyRetired"));
    expect(await db.copy.findUnique({ where: { id: first!.id } })).toMatchObject({ retiredAt });
  });

  test("on loan is refused (P007-AC6), until it is returned", async () => {
    const { id, copies } = await createBookRow({}, 1);
    const { id: loanId, memberId } = await createLoan(copies[0]!.id);
    expect(await retireCopy(librarian, copies[0]!.id)).toEqual(refused("books.copyOnLoan"));
    expect(await statuses(id)).toEqual(["ON_LOAN"]);

    await db.loan.update({
      where: { id: loanId },
      data: { status: "RETURNED", returnedAt: new Date(), returnedById: memberId },
    });
    expect((await retireCopy(librarian, copies[0]!.id)).ok).toBe(true);
    expect(await db.loan.count({ where: { copyId: copies[0]!.id } })).toBe(1); // P007-D4
  });

  test("that doesn't exist is reported", async () => {
    expect(await retireCopy(librarian, UNKNOWN)).toEqual(refused("books.notFound"));
  });
});

describe("a book", () => {
  test("is retired with all of its copies (P007-FR06)", async () => {
    const { id, copies } = await createBookRow({}, 3);
    await createLoan(copies[1]!.id, { returned: true });
    await retireCopy(librarian, copies[0]!.id);
    const early = await db.copy.findUniqueOrThrow({ where: { id: copies[0]!.id } });

    expect((await retireBook(librarian, id)).ok).toBe(true);
    expect(await getManagedBook(librarian, id)).toMatchObject({ retired: true });
    expect(await statuses(id)).toEqual(["RETIRED", "RETIRED", "RETIRED"]);
    // A copy that was already retired keeps its date.
    expect(await db.copy.findUnique({ where: { id: early.id } })).toEqual(early);
    expect(await retireBook(librarian, id)).toEqual(refused("books.retired"));
  });

  test("with a copy on loan is refused as a whole", async () => {
    const { id, copies } = await createBookRow({}, 3);
    await createLoan(copies[2]!.id);
    expect(await retireBook(librarian, id)).toEqual(refused("books.hasLoans"));
    expect(await getManagedBook(librarian, id)).toMatchObject({ retired: false });
    expect(await statuses(id)).toEqual(["AVAILABLE", "AVAILABLE", "ON_LOAN"]);
  });

  test("without copies can be retired, and an unknown one is reported", async () => {
    const { id } = await createBookRow();
    expect((await retireBook(librarian, id)).ok).toBe(true);
    expect(await retireBook(librarian, UNKNOWN)).toEqual(refused("books.notFound"));
  });
});

describe("at the same moment", () => {
  /** Borrows the way phase 05 will: lock an available copy, then insert (T210-R2). */
  const borrow = (copyId: string, memberId: string) =>
    runInTransaction(async (tx) => {
      const rows = await tx.$queryRaw<unknown[]>`
        SELECT id FROM copy WHERE id = ${copyId}::uuid AND retired_at IS NULL FOR UPDATE`;
      if (rows.length === 0) return false;
      await tx.$executeRaw`
        INSERT INTO loan (member_id, copy_id, due_date)
        VALUES (${memberId}, ${copyId}::uuid, '2027-01-01')`;
      return true;
    });

  test.each([
    ["copy", (_: string, copyId: string) => retireCopy(librarian, copyId)],
    ["book", (bookId: string) => retireBook(librarian, bookId)],
  ])("a %s is borrowed or retired, never both (SC-003)", { timeout: 60_000 }, async (_, retire) => {
    const { id: memberId } = await createAccount();
    const winners = new Set<string>();
    for (let round = 0; round < 25; round++) {
      const { id, copies } = await createBookRow({}, 1);
      const copyId = copies[0]!.id;
      const race = [() => borrow(copyId, memberId), async () => (await retire(id, copyId)).ok];
      if (round % 2) race.reverse();
      const results = await Promise.all(race.map((run) => run()));
      expect(results.filter(Boolean)).toHaveLength(1);
      expect(await db.copy.count({ where: { id: copyId, retiredAt: { not: null }, loans: { some: {} } } })).toBe(0);
      winners.add((await statuses(id))[0]!);
    }
    expect([...winners].every((status) => ["ON_LOAN", "RETIRED"].includes(status))).toBe(true);
  });

  test("a book being retired never gets an active copy", { timeout: 60_000 }, async () => {
    for (let round = 0; round < 25; round++) {
      const { id } = await createBookRow({}, 1);
      const race = [() => addCopies(librarian, id, 2), () => retireBook(librarian, id)];
      if (round % 2) race.reverse();
      await Promise.all(race.map((run) => run()));
      expect(await getManagedBook(librarian, id)).toMatchObject({ retired: true });
      expect(new Set(await statuses(id))).toEqual(new Set(["RETIRED"]));
    }
  });

  test("a retire waits for a borrow that hasn't finished", async () => {
    const { copies } = await createBookRow({}, 1);
    const { id: memberId } = await createAccount();
    const copyId = copies[0]!.id;
    let retiring: ReturnType<typeof retireCopy> | undefined;
    await runInTransaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM copy WHERE id = ${copyId}::uuid FOR UPDATE`;
      retiring = retireCopy(librarian, copyId);
      await new Promise((resolve) => setTimeout(resolve, 200));
      await tx.$executeRaw`
        INSERT INTO loan (member_id, copy_id, due_date)
        VALUES (${memberId}, ${copyId}::uuid, '2027-01-01')`;
    });
    expect(await retiring).toEqual(refused("books.copyOnLoan"));
  });
});
