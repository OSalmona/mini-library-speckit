# Implementation Plan: Catalogue Management

**Branch**: `003-catalogue-management` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

## Summary

Librarians get a management area where they add, find, edit, retire and restore books, and add and retire copies. This phase creates the catalogue tables and the `loan` table, which it only reads.

Pages read through a books service. Every change is a Server Action that checks for a librarian, then runs one transaction with row locks. Unique indexes back each rule. Reasons are in [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5 (strict), Node.js 26, pnpm 12

**Primary Dependencies**: Next.js 16.5.3 (Cache Components on), React 19.3, next-intl 4.17, Zod 4, Prisma 7. No new dependencies

**Storage**: PostgreSQL 18 with `citext` and `pg_trgm` (already enabled). New tables: `book`, `category`, `book_category`, `copy`, `loan`

**Testing**: Vitest (unit, and database tests on real PostgreSQL), Playwright in three browser engines, axe

**Target Platform**: Linux server behind Caddy; the browsers in P001-FR09

**Project Type**: Web application, one Next.js codebase

**Performance Goals**: The librarian's search answers in under 1 second with 50,000 books (SC-005). Measured on this design: 4 to 270 ms per query (research R4)

**Constraints**: Librarians only, checked on every page and action; forms work without JavaScript (T300-R9); no network calls in a transaction (T210-R9); WCAG 2.2 AA; 360 px

**Scale/Scope**: One branch, 50,000 books, 4 pages, 6 actions

No NEEDS CLARIFICATION items remain.

## Constitution Check

*GATE: checked before Phase 0 and again after Phase 1 design.*

| Principle | Before | After design | Evidence |
|-----------|--------|--------------|----------|
| I. Traceable | Pass | Pass | Requirements cite P007, P003 and P001. New owner decisions are P007-D8 and D9. |
| II. Layers | Pass | Pass | Action → books service → repositories. The only exception used is the seed, which T310-R2 allows. |
| III. Data integrity | Pass | Pass | Unique ISBN, copy ID and category; one active loan per copy. Locks follow `book` → `copy`. Counts and status are derived. |
| IV. Boundaries | Pass | Pass | Every page and action calls `requireLibrarian`, and the service checks the actor again. All input is parsed. Search terms are parameters, with `%` and `_` escaped. |
| V. Arabic and English | Pass | Pass | All text is in the catalogues. ISBN and number fields accept both digit sets. ISBNs and copy IDs stay in 0-9. |
| VI. Tests | Pass | Pass | BR-08 and every lock run on real PostgreSQL, including a borrow racing a retire. |
| VII. Simplicity | Pass | Pass | No new dependency, dialog library or image service. |

No violations, so there is no Complexity Tracking section. No accepted TDR is contradicted.

## Project Structure

### Documentation (this feature)

```text
specs/003-catalogue-management/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── pages-and-actions.md
│   └── server-modules.md
├── checklists/requirements.md
└── tasks.md                  # created by /speckit-tasks
```

### Source Code (repository root)

New files, and existing files that change (marked *):

```text
messages/{ar,en}.json *
package.json *                      # db:seed:sample
prisma/
├── schema.prisma *
├── seed.ts *                       # optional sample books
├── sample-books.ts
└── migrations/<timestamp>_catalogue/migration.sql
src/
├── actions/books.ts
├── app/[locale]/
│   ├── layout.tsx *                # message groups for the forms
│   └── manage/books/
│       ├── page.tsx                # list
│       ├── new/page.tsx
│       └── [bookId]/{page.tsx, edit/page.tsx}
├── components/
│   ├── account-menu.tsx *          # link for librarians
│   ├── {use-form-action.ts, form-message.tsx}  # moved from auth/
│   ├── books/                      # book form, copy list, confirm, cover, search
│   └── ui/{form-field.tsx *, textarea.tsx}
├── lib/
│   ├── action-result.ts *
│   ├── isbn.ts
│   ├── search-text.ts              # normaliseForSearch, used again in phase 04
│   └── schemas/books.ts
└── server/
    ├── services/books.ts
    └── repositories/{books,copies}.ts
tests/{unit,db,e2e}/
```

**Structure Decision**: The layout in `Engineering/architecture.md` §3. Management pages share the `/manage` address, so later phases can add theirs beside them.

## Implementation Order

1. **Shared base**: schema and migration, ISBN and search-text helpers, schemas, repositories, the shared form hook.
2. **User Stories 1 and 2**: add a book with copies, for librarians only.
3. **User Story 3**: list, search and edit.
4. **User Stories 4 and 5**: add copies, then retire copies and books.
5. **User Story 6**: restore a retired book.
6. **Sample books and documents**: the seed, then `Engineering/database.md` (T5, the new restore operation, and the ISBN and copy-ID checks).

## Risks to Check Early

| Risk | Check |
|------|-------|
| Prisma may see the hand-written indexes and copy-ID function as drift and try to remove them | After the migration, run `prisma migrate dev` again and expect no changes |
| Two librarians adding the same new categories may deadlock | Insert names in sorted order; test 20 simultaneous adds (SC-002) |
| Loan rows arrive before the code that creates them | Tests insert them directly. Phase 05 must lock the copy first, as T210-R2 says |
| Repeated form fields (categories) are lost by `Object.fromEntries` | Read them with `getAll`, with an action test |
| The database tests reset `mini_library_test`, which needs the project owner's consent for each session | Ask before the first run |
