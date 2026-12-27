# T400 — ORM: Prisma

| Field | Value |
|-------|-------|
| Status | Accepted |
| Date | 2026-12-23 |
| Deciders | Project owner |
| Supersedes | — |
| Related | T200, T210, T300, T310 |

## Context
Server-side code (T300) needs type-safe access to PostgreSQL (T200), a single source of truth for the schema, and repeatable migrations across dev, test and prod.

## Decision
**Prisma** is the ORM. It is used for the schema definition (`schema.prisma`), migrations (Prisma Migrate) and data access (Prisma Client). Use the latest stable Prisma major at project start, with the PostgreSQL provider.

## Rules
| ID | Rule |
|----|------|
| T400-R1 | `prisma/schema.prisma` is the single source of truth for tables, relations and enums. |
| T400-R2 | Schema changes are made only with `prisma migrate dev`, which creates migration files committed to git. Production uses `prisma migrate deploy`. Never use `db push` against shared or production databases. |
| T400-R3 | There is **one Prisma Client instance** per process, exported from `src/server/db.ts` and reused across hot reloads in development, with the global singleton pattern. |
| T400-R4 | *Replaced by T310-R2: Prisma Client is imported only in `src/server/repositories/**`, `db.ts`, the seed and the Better Auth adapter.* ~~Prisma is imported **only** in `src/server/**` (queries and services) and scripts. Never in components or actions directly (T300-R6), and never in client code (T300-R11).~~ |
| T400-R5 | Database features Prisma can't express, such as partial unique indexes (T200-R3), `CHECK` constraints and `pg_trgm` indexes (T200-R10), are added as **raw SQL inside a Prisma migration**, with a comment pointing to the TDR or BR. |
| T400-R6 | Multi-step business operations (borrow P005-FR09, return with fine P006-FR02–FR03, CSV import P007-FR13) use `prisma.$transaction`. Borrowing uses an interactive transaction with row locking or `Serializable` isolation, and retries on serialization failure. |
| T400-R7 | Money fields use `Int`, timestamps use `DateTime` (`timestamptz`), and statuses use Prisma `enum` (for example `LoanStatus`, `FineStatus`, `Role`). |
| T400-R8 | Seed data (an initial librarian account P002-D11, sample books) lives in `prisma/seed.ts`. |
| T400-R9 | Model names use singular PascalCase in Prisma (`Book`, `Copy`, `Loan`), mapped to snake_case tables and columns with `@@map` and `@map`. |
| T400-R10 | Use the **latest stable Prisma major** at project start, and set it up following the official Prisma + Next.js guide for that version (driver adapter, config file). Changing majors needs a new TDR. |
| T400-R11 | Tests run against a **separate PostgreSQL test database** (`DATABASE_URL` from `.env.test`). It is reset with `prisma migrate reset --force` before each test run. Tests never use a mocked Prisma Client for business rules such as BR-01 and BR-09. |
| T400-R12 | Book categories are a many-to-many relation (`Book` ↔ `Category`) (P003-D8). |

## Alternatives considered
| Option | Why not chosen |
|--------|----------------|
| Drizzle ORM | Lighter and closer to SQL, but the project owner chose Prisma for its mature migrations, tooling (Prisma Studio) and widespread use with Next.js. |
| TypeORM / Sequelize | Weaker TypeScript type-safety and an older design. |
| Raw SQL (`pg`) only | No type-safe models or migration tooling. More hand-written code. |

## Consequences
**Positive**
- Generated, fully typed client. Schema changes cause compile errors where code needs updating.
- Migrations are reviewable in pull requests and repeatable across environments.
- Prisma Studio helps with inspecting data during development.

**Negative / trade-offs**
- Some PostgreSQL features need raw SQL migrations (T400-R5), and their behavior isn't visible in `schema.prisma`.
- Complex search queries (Arabic-normalised trigram search) will probably use `$queryRaw`, which loses some type-safety and must be parameterised to avoid SQL injection.
- A code-generation step (`prisma generate`) must run in development, in CI and at build time.

## Open points
All resolved (2026-12-23):

| ID | Point | Resolution |
|----|-------|-----------|
| T400-Q1 | Prisma version and setup | Latest stable major, official guide → T400-R10 |
| T400-Q2 | Test database | Separate Postgres test DB, reset per run → T400-R11 |

## Change history
| Date | Change |
|------|--------|
| 2026-12-23 | Created and accepted. |
| 2026-12-23 | Open points resolved: version (R10), test DB (R11); categories many-to-many (R12). |
| 2026-12-23 | R4 replaced by T310-R2 (repository layer). |
| 2026-12-23 | R6: the choice between row locking and `SERIALIZABLE` is made in T210 (row locking at `READ COMMITTED`). |
| 2026-12-27 | R10: the version choice is superseded by T410 (Prisma 7). |
