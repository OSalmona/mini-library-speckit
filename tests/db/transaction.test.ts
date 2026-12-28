import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { runInTransaction, TransactionConflictError } from "@/server/repositories/transaction";

// Scratch tables for this file only. They are never part of a migration.
beforeAll(async () => {
  await db.$executeRaw`CREATE TABLE scratch (id int PRIMARY KEY, n int NOT NULL)`;
  // In a schema of its own, because the real index has the same name.
  await db.$executeRaw`CREATE SCHEMA scratch_space`;
  await db.$executeRaw`CREATE TABLE scratch_space.scratch_loan (copy_id int NOT NULL)`;
  await db.$executeRaw`CREATE UNIQUE INDEX loan_one_active_per_copy ON scratch_space.scratch_loan (copy_id)`;
});
beforeEach(async () => {
  await db.$executeRaw`TRUNCATE scratch, scratch_space.scratch_loan`;
  await db.$executeRaw`INSERT INTO scratch VALUES (1, 0), (2, 0)`;
});
afterAll(async () => {
  await db.$executeRaw`DROP TABLE scratch`;
  await db.$executeRaw`DROP SCHEMA scratch_space CASCADE`;
  await db.$disconnect();
});

const add = (tx: Prisma.TransactionClient, id: number) =>
  tx.$executeRaw`UPDATE scratch SET n = n + 1 WHERE id = ${id}`;

async function values() {
  const rows = await db.$queryRaw<{ n: number }[]>`SELECT n FROM scratch ORDER BY id`;
  return rows.map((row) => row.n);
}

test("commits and returns the value", async () => {
  await expect(runInTransaction(async (tx) => add(tx, 1))).resolves.toBe(1);
  expect(await values()).toEqual([1, 0]);
});

test("undoes everything when a step fails, without retrying", async () => {
  let runs = 0;
  const failure = new Error("step 2 failed");
  await expect(
    runInTransaction(async (tx) => {
      runs++;
      await add(tx, 1);
      throw failure;
    }),
  ).rejects.toBe(failure);
  expect(runs).toBe(1);
  expect(await values()).toEqual([0, 0]);
});

test("runs at READ COMMITTED", async () => {
  const [row] = await runInTransaction(
    (tx) => tx.$queryRaw<{ transaction_isolation: string }[]>`SHOW transaction_isolation`,
  );
  expect(row?.transaction_isolation).toBe("read committed");
});

test("retries a real deadlock until both transactions complete", async () => {
  let runs = 0;
  let waiting = 0;
  let release = () => {};
  const bothHoldALock = new Promise<void>((resolve) => (release = resolve));

  // Each locks one row, waits for the other, then asks for the other's row.
  const cross = (first: number, second: number) =>
    runInTransaction(async (tx) => {
      runs++;
      await add(tx, first);
      if (++waiting === 2) release();
      await bothHoldALock;
      await add(tx, second);
    });

  await Promise.all([cross(1, 2), cross(2, 1)]);
  expect(runs).toBeGreaterThan(2);
  expect(await values()).toEqual([2, 2]);
});

test("retries when two loans race for one copy", async () => {
  await db.$executeRaw`INSERT INTO scratch_space.scratch_loan VALUES (7)`;
  let runs = 0;
  await runInTransaction(async (tx) => {
    if (++runs === 1) await tx.$executeRaw`INSERT INTO scratch_space.scratch_loan VALUES (7)`;
  });
  expect(runs).toBe(2);
});

test("doesn't retry other unique violations", async () => {
  let runs = 0;
  await expect(
    runInTransaction(async (tx) => {
      runs++;
      await tx.$executeRaw`INSERT INTO scratch VALUES (1, 0)`;
    }),
  ).rejects.not.toBeInstanceOf(TransactionConflictError);
  expect(runs).toBe(1);
});

test.each(["40P01", "40001"])("gives up on %s after 3 retries, leaving nothing", async (code) => {
  let runs = 0;
  await expect(
    runInTransaction(async (tx) => {
      runs++;
      await add(tx, 1);
      await tx.$executeRawUnsafe(`DO $$ BEGIN RAISE EXCEPTION 'x' USING ERRCODE = '${code}'; END $$`);
    }),
  ).rejects.toBeInstanceOf(TransactionConflictError);
  expect(runs).toBe(4);
  expect(await values()).toEqual([0, 0]);
});
