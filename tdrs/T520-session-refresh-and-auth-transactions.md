# T520 — Session Refresh in the Proxy and Better Auth's Transactions

| Field | Value |
|-------|-------|
| Status | Accepted |
| Date | 2026-12-28 |
| Deciders | Project owner |
| Supersedes | — (adds two narrow exceptions to T300-R1, T310-R1 and T310-R5) |
| Related | T300, T310, T400, T500, T510, P002 |

## Context
Two parts of T500 can't be built without going against T300 or T310:
- **Idle timeout** (P002-FR18, T500-R7). Opening a page counts as activity, so it must extend the session. That is a write during a page request, but T300-R1 allows state changes only in Server Actions. Pages can't do it either, because Server Components can't set cookies.
- **Registration and password reset.** Better Auth opens these transactions through its own Prisma adapter. T310-R5 says services open every transaction through `runInTransaction`, which the adapter can't join.

Constitution 1.1.0 already allows the second. The project owner approved the first on 2026-12-28 as an exception to Principle II.

## Decision
- `src/proxy.ts` extends the session on page requests, by calling one service function.
- Better Auth's adapter may open transactions for its own tables.

## Rules
| ID | Rule |
|----|------|
| T520-R1 | The proxy may call `refreshSession` in `src/server/services/auth.ts`. It may call no other service and write nothing else. |
| T520-R2 | It does so only for GET page requests that carry a session cookie. Prefetches are excluded. Server Actions extend the session themselves. |
| T520-R3 | The proxy makes no access decisions. Pages and actions still check the session themselves (T500-R8). |
| T520-R4 | The Prisma adapter runs with `transaction: true`. Better Auth's transactions cover only `user`, `session`, `account` and `verification`. |
| T520-R5 | Each such operation is one atomic transaction with no network calls inside it (T210-R9). A test on PostgreSQL proves that a failed reset changes nothing. |
| T520-R6 | Every other transaction still uses `runInTransaction` (T310-R5). |

## Alternatives considered
| Option | Why not chosen |
|--------|----------------|
| Extend the session only in Server Actions | People who are only browsing would be logged out after 30 minutes. |
| A browser timer that calls a Server Action | Needs JavaScript, and keeps an abandoned page logged in. |
| Write the auth tables ourselves | Replaces the parts of Better Auth that T500 chose it for. |

## Consequences
**Positive**
- The idle timeout follows real activity, as P002-FR18 requires.
- Password reset changes the password, sessions, lock and verified status together.

**Negative / trade-offs**
- Each page request from a logged-in user costs one small database write.
- We rely on Better Auth internals, so its version is pinned exactly.

## Open points
None.

## Change history
| Date | Change |
|------|--------|
| 2026-12-28 | Created during phase 02 analysis. |
| 2026-12-28 | Accepted by the project owner. |
