# T210 — Concurrency: READ COMMITTED with Explicit Row Locks

| Field | Value |
|-------|-------|
| Status | Accepted |
| Date | 2026-12-23 |
| Deciders | Project owner |
| Supersedes | — |
| Related | T200 (R3, R4), T310 (R4, R5), T400 (R6), P005, P006, P007, [`Engineering/database.md` §5](../Engineering/database.md#5-transactions) |

## Context
Borrowing must stay correct when requests arrive at the same moment. A member must never exceed 3 active loans (BR-01, P005-AC7), and the last copy must never go to two members (P005-AC6, P005-FR09). Returns, fine payments and retiring books or copies race with borrows too (P006-FR04, P007-FR05, P007-FR06).
T200-R4 and T400-R6 allowed either explicit row locking or `SERIALIZABLE` isolation, but didn't choose one. This TDR chooses, and refines T200 within its block.

## Decision
Transactions run at PostgreSQL's default isolation level, **`READ COMMITTED`**. Concurrency is controlled with **explicit row locks** (`SELECT … FOR UPDATE`, and `FOR UPDATE SKIP LOCKED` when picking a copy), placed on the rows each operation depends on. **Database constraints back up every critical invariant**, and transactions that collide are retried.
We do **not** use `SERIALIZABLE`.

## Rules
| ID | Rule |
|----|------|
| T210-R1 | Every transaction uses `READ COMMITTED`. `runInTransaction` (T310-R5) sets it explicitly; no code raises the isolation level. |
| T210-R2 | **Borrow** first locks the member's `user` row (`FOR UPDATE`), then checks eligibility (BR-05, BR-09, BR-01), then picks one available copy with `FOR UPDATE OF copy SKIP LOCKED`, then inserts the loan. This order is fixed. |
| T210-R3 | **Record a return** locks the `loan` row. **Retire a copy** locks the `copy` row. **Retire a book** and **add copies** lock the `book` row, and retire a book also locks its copy rows. |
| T210-R4 | **Lock order is always** `user` → `book` → `copy` (by `id`) → `loan`. A transaction that needs several rows of the same table locks them in ascending `id` order. This prevents deadlocks. |
| T210-R5 | Operations that change one row use a **single conditional statement** instead of a lock: mark a fine paid (`… WHERE status = 'UNPAID'`), the login failure counter (`failed_login_count = failed_login_count + 1`), and claiming a reminder (`INSERT … ON CONFLICT DO NOTHING`). |
| T210-R6 | Every invariant that locking protects is **also a constraint**. The partial unique index `loan_one_active_per_copy` (T200-R3) and `UNIQUE (fine.loan_id)` are examples. If a lock is missed or a timing gap remains, the transaction fails; it can never commit bad data. |
| T210-R7 | `runInTransaction` retries the whole transaction **up to 3 times** on deadlock (`40P01`), serialization failure (`40001`) or a violation of `loan_one_active_per_copy`. Business checks therefore run again on fresh data. After the last attempt it returns the business error, for example `loans.copyUnavailable`, or throws. |
| T210-R8 | Locking queries are raw SQL (`tx.$queryRaw`) in repositories only (T310-R2, T400-R5). They are always parameterised and named after what they lock, for example `lockMemberForUpdate` and `pickAvailableCopyForUpdate`. |
| T210-R9 | **No network I/O while locks are held.** Emails, ISBN lookups and any other external call happen before the transaction starts or after it commits. |
| T210-R10 | Concurrency tests against the real test database (T400-R11) cover P005-AC6 and P005-AC7, and a borrow racing a retire of the same copy. |

## Alternatives considered
| Option | Why not chosen |
|--------|----------------|
| `SERIALIZABLE` for all transactions | Correct without hand-placed locks, but PostgreSQL aborts transactions whose reads overlap, even unrelated borrows of the same book. Retries become routine under load, and abort causes are harder to reason about. |
| `SERIALIZABLE` only for borrow | Two isolation models in one codebase. Borrow still collides with returns and retires, which would then need their own reasoning. |
| Optimistic locking (a version column with compare-and-set) | Needs a `version` column on `user` and `copy`, and retries whenever two requests collide. Row locks express the BR-01 "count, then insert" check more directly. |
| Advisory locks (`pg_advisory_xact_lock`) | Work, but the locked rows aren't visible in the schema, the keys must be managed by hand, and they're easy to misuse. |
| Application-level locks (in-memory or Redis) | Don't work across processes or containers, and add a datastore (T200-R1). |

## Consequences
**Positive**
- Locks cover only the rows that matter. Borrows by different members, or of different books, never wait for or abort each other.
- The behaviour is predictable: the second request waits, then sees the first request's result.
- Constraints make the rare timing gap safe instead of a correctness risk.

**Negative / trade-offs**
- Developers must take the right lock in the right order (R2–R4). A missed lock is caught by a constraint (R6), but shows up as a retry or an error, not as correct behaviour. This needs code review and the tests in R10.
- `SKIP LOCKED` plus a per-statement snapshot leaves a small gap. That gap is closed by the partial unique index and a retry (R6, R7), not by the lock alone.
- Locking queries are raw SQL, which loses some of Prisma's type-safety (T400 consequences).

## Open points
None.

## Change history
| Date | Change |
|------|--------|
| 2026-12-23 | Created and accepted. Chooses row locking over `SERIALIZABLE` for T200-R4 and T400-R6. |
