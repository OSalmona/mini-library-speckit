import "server-only";
import { setTimeout as sleep } from "node:timers/promises";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";

const MAX_RETRIES = 3;

/** Every attempt collided with another transaction. Services turn this into a business error. */
export class TransactionConflictError extends Error {
  constructor(cause: unknown) {
    super("The transaction kept colliding with others.", { cause });
    this.name = "TransactionConflictError";
  }
}

// Deadlock, serialization failure, and Prisma's own code for both.
const COLLISION_CODES = new Set(["40P01", "40001", "P2034"]);
// A race for the same copy, caught by the index (T210-R6, R7).
const ACTIVE_LOAN_INDEX = "loan_one_active_per_copy";

/**
 * Prisma puts the database's code in a different place for its own queries than
 * for raw SQL, so this looks through the whole error.
 */
function isCollision(error: unknown, depth = 0): boolean {
  if (typeof error !== "object" || error === null || depth > 6) return false;
  const values = new Set([
    ...Object.values(error),
    // Not enumerable on Error objects
    (error as { message?: unknown }).message,
    (error as { cause?: unknown }).cause,
  ]);
  return [...values].some((value) =>
    typeof value === "string"
      ? COLLISION_CODES.has(value) || value.includes(`"${ACTIVE_LOAN_INDEX}"`)
      : isCollision(value, depth + 1),
  );
}

/**
 * Runs `fn` in one READ COMMITTED transaction (T210-R1). If `fn` throws,
 * everything is undone. Collisions are retried up to 3 times (T210-R7), so `fn`
 * can run more than once and must do no network I/O (T210-R9).
 */
export async function runInTransaction<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let retry = 0; ; retry++) {
    try {
      return await db.$transaction(fn, {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      });
    } catch (error) {
      if (!isCollision(error)) throw error;
      if (retry === MAX_RETRIES) throw new TransactionConflictError(error);
      // A short random wait, so the same transactions don't collide again.
      await sleep(Math.random() * 50 * (retry + 1));
    }
  }
}
