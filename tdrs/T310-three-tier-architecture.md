# T310 — Three-Tier Layered Architecture with a Repository Layer

| Field | Value |
|-------|-------|
| Status | Accepted |
| Date | 2026-12-23 |
| Deciders | Project owner |
| Supersedes | T300-R10 and the T300 *Layering* diagram; T400-R4 (in part) |
| Related | T300, T400, T500, T800, [`Engineering/architecture.md`](../Engineering/architecture.md) |

## Context
T300 placed Server Actions over a service layer, but let both services and read-only `src/server/queries/` call Prisma directly. Business rules and database access were in the same files, and reads used a different path from writes.
The project owner wants a strict **three-tier architecture**: presentation, business logic and data access, each with one job, and with database code in one place.
This TDR refines T300. It doesn't replace it. Every other T300 rule still applies.

## Decision
The server code is split into these layers. Each layer may call **only the layer directly below it**:

| # | Layer | Location | Responsibility |
|---|-------|----------|----------------|
| 1 | **Presentation: App Router** | `src/app/[locale]/**` (`page.tsx`, `layout.tsx`), `src/components/**` | Routing, rendering, forms. No business rules, no Prisma. |
| 2 | **Action layer: Server Actions** | `src/actions/<domain>.ts` (`"use server"`) | Entry point for every mutation: authenticate, validate input with Zod (T800), call one service function, revalidate, return a typed result. |
| 3 | **Business logic layer: Services** | `src/server/services/<domain>.ts` | Business rules (BR-xx), authorisation on specific records, orchestration, transaction boundaries. |
| 4 | **Data layer: Repositories** | `src/server/repositories/<domain>.ts` | The **only** code that uses Prisma Client. Reads and writes rows; no business decisions. |
| — | Database | Prisma Client (`src/server/db.ts`) → PostgreSQL | T200, T400 |

**Reads** skip the action layer. A Server Component page calls a service read function directly (page → service → repository). Next.js designs Server Actions for mutations: they are POST requests, the client sends them one at a time, and they aren't meant for loading page data. Using them for reads would make pages slower and gain nothing.

## Rules
| ID | Rule |
|----|------|
| T310-R1 | Imports go **down one layer only**: `app` → `actions` (mutations) or `services` (reads); `actions` → `services`; `services` → `repositories`; `repositories` → `db`. A layer never imports from a layer above it. **Dependency rule:** lower layers must not depend on framework request APIs used by upper layers. Services and repositories never import `next/*` request or cache APIs (`next/navigation`, `next/cache`, `next/headers`), and never receive `FormData`. See [`Engineering/architecture.md` §4](../Engineering/architecture.md#4-the-dependency-rule). |
| T310-R2 | **Prisma Client is imported only in `src/server/repositories/**`, `src/server/db.ts`, `prisma/seed.ts` and Better Auth's adapter in `src/server/auth.ts`** (T500-R1). Services, actions and components never import `@/server/db` or `@prisma/client` runtime values. This replaces T400-R4. Importing Prisma-generated **types** is allowed anywhere on the server. |
| T310-R3 | Repositories hold **no business rules**. They take plain arguments, run one query or one closely related set of queries, and return data. Names describe the data, not the use case: `findActiveLoansByMember`, `countActiveLoans`, `createLoan`, `lockCopyForUpdate`. |
| T310-R4 | Every repository function accepts an optional **transaction client** (`tx: Prisma.TransactionClient = db`) as its last argument, so a service can make several repository calls inside one `db.$transaction` (T400-R6). |
| T310-R5 | **Services own transactions.** A service opens `db.$transaction(async (tx) => …)` through the helper `runInTransaction` in `src/server/repositories/transaction.ts`, and passes `tx` to each repository call. Retrying on serialization failure (T400-R6) happens inside that helper. |
| T310-R6 | Services receive **already validated, typed input** (`z.infer<…>`, T800) plus the **actor**, the current user from `requireMember()` or `requireLibrarian()` (T500-R8). They check rules about specific records, for example that a member can only see their own loans. |
| T310-R7 | Services return domain results. Expected business failures (borrow limit reached, copy unavailable) are returned as typed errors with a message key, for example `{ ok: false, error: "loans.limitReached" }`, not thrown (T300-R7). Unexpected failures throw. |
| T310-R8 | Server Actions stay thin (T300-R6). In order, they: (1) get the session and check the role, (2) parse input with the Zod schema (T800), (3) call **one** service function, (4) call `revalidatePath` or `revalidateTag` on success, (5) return the typed result. |
| T310-R9 | Pages read data by calling **service read functions** (for example `getBookDetails`, `searchCatalogue`). This replaces T300-R10: there is no `src/server/queries/` folder. Pages validate `params` and `searchParams` with Zod before using them (T800-R4). |
| T310-R10 | Services and repositories import `server-only` (T300-R11). Background scripts (T300-R13) call services, never repositories directly. |
| T310-R11 | A domain keeps the same name across layers: `actions/loans.ts` → `services/loans.ts` → `repositories/loans.ts`. A service may call several repositories. A service may call another domain's service only for its read functions, never for its mutations, to avoid tangled transactions. |
| T310-R12 | Layer boundaries are enforced by ESLint (`no-restricted-imports` per folder) and checked in code review. |
| T310-R13 | **Tests:** services are tested against the real test database (T400-R11). Repositories are covered through those service tests. Actions are tested for authentication, validation and result shape. |

## Alternatives considered
| Option | Why not chosen |
|--------|----------------|
| Keep T300 as written (services and queries call Prisma) | Mixes rules with SQL and spreads Prisma across two folders. The project owner explicitly wants a separate repository layer. |
| Route all reads through Server Actions too | Server Actions are POST requests sent one at a time and aren't meant for fetching data; pages would be slower and caching harder. |
| Generic repository (`Repository<T>` with CRUD) | Hides the queries we actually need (locking, trigram search, aggregates) behind a lowest-common-denominator API. Domain-specific functions are clearer. |
| Classes and dependency injection containers | More ceremony than a small app needs. Plain module functions with a passed `tx` are enough and easy to test. |

## Consequences
**Positive**
- All database access is in one folder, so it is easy to audit, optimise and secure (raw SQL from T400-R5 lives only here).
- Business rules can be read without SQL noise, and are shared unchanged by actions, pages and cron scripts.
- Clear rules on what each file may import make code review mechanical.

**Negative / trade-offs**
- More files per feature: action, schema, service and repository.
- Simple reads pass through a service that does little more than call the repository. We accept that to keep the rules uniform.
- Passing `tx` through every repository call is easy to forget. If you forget, the query runs outside the transaction. Code review and service tests must catch this.

## Open points
None.

## Change history
| Date | Change |
|------|--------|
| 2026-12-23 | Created and accepted. Supersedes T300-R10 and T300's layering diagram, and replaces T400-R4. |
