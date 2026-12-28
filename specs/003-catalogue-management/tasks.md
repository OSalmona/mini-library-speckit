# Tasks: Catalogue Management

**Input**: [Design documents](./)

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Included, because Constitution VI requires them. Write each story's tests first and see them fail before implementing.

**Organization**: Tasks are grouped by user story, in the spec's priority order.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no unfinished dependency)
- **[Story]**: the user story in spec.md
- "the pages contract" is `contracts/pages-and-actions.md`; "the modules contract" is `contracts/server-modules.md`

## Phase 1: Setup

**Purpose**: Consent and shared interface parts

- [X] T001 Get the project owner's consent to reset `mini_library_test` during this work, and check that the services run (`pnpm services:up`), as `specs/003-catalogue-management/quickstart.md` describes
- [X] T002 [P] Move `src/components/auth/use-auth-form.ts` to `src/components/use-form-action.ts` as `useFormAction`, and update the forms in `src/components/auth/`. Behaviour doesn't change
- [X] T003 [P] Create `src/components/ui/textarea.tsx`, and let `src/components/ui/form-field.tsx` show it for multi-line fields; extend `tests/unit/form-field.test.tsx` first

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The tables, the shared rules and test data that every story uses

**⚠️ CRITICAL**: No user story can start until this phase is complete.

### Database

- [X] T004 Write constraint tests in `tests/db/catalogue-constraints.test.ts` for every unique rule, check and foreign key in `specs/003-catalogue-management/data-model.md`, including copy IDs past `C-999999` (research R3) and a second active loan for one copy
- [X] T005 Add the enum and models to `prisma/schema.prisma` with the types, nullability and defaults defined in `data-model.md` for: `book.isbn`, `book.title`, `book.authors`, `book.publication_year`, `book.description`, `book.cover_url`, `book.search_text`, `book.retired_at`; `category.name`; `book_category.book_id`, `book_category.category_id`; `copy.code`, `copy.book_id`, `copy.retired_at`; `loan.member_id`, `loan.copy_id`, `loan.status`, `loan.borrowed_at`, `loan.due_date`, `loan.returned_at`, `loan.returned_by_id`
- [X] T006 Create the migration `prisma/migrations/<timestamp>_catalogue/migration.sql` with `--create-only`, and add as raw SQL, citing the rule for each: the copy-ID sequence and function behind `copy.code`, the checks that `data-model.md` defines for `book.isbn`, `book.title`, `book.authors`, `book.publication_year`, `book.cover_url`, `category.name`, `copy.code`, `loan.status` and `loan.returned_by_id`, and the partial and trigram indexes. Apply it (depends on T005)
- [X] T007 Run `pnpm db:migrate` again and confirm that Prisma finds no drift in `prisma/schema.prisma`. **If it wants to remove the raw SQL, stop and fix that first**. Then see T004 pass (depends on T004, T006)

### Shared rules

- [X] T008 [P] Write `tests/unit/isbn.test.ts`, then create `src/lib/isbn.ts` with `toIsbn13` (research R1): both forms, the `X` check digit, Arabic-Indic digits, separators, wrong check digits and other prefixes
- [X] T009 [P] Write `tests/unit/search-text.test.ts`, then create `src/lib/search-text.ts` with `normaliseForSearch` and `toSearchTerm` (research R5, P003-D7)
- [X] T010 [P] Add the `books.*` error keys from the pages contract and the new `validation.*` keys to `messages/ar.json` and `messages/en.json`
- [X] T011 Write `tests/unit/book-schemas.test.ts`, then create `src/lib/schemas/books.ts` with `bookSchema`, `createBookSchema`, `copiesSchema`, `bookListParams` and `idSchema`, following "Input rules" in `data-model.md` for `book.title`, `book.authors`, `book.isbn`, `book.publication_year`, `book.description`, `book.cover_url` and `category.name` (depends on T008, T010)

### Test data

- [X] T012 Create `tests/setup/books.ts`: a valid unused ISBN, a book with copies created directly in the database, a librarian actor, and a loan on a copy (depends on T006)
- [X] T013 Create `tests/setup/e2e-librarian.ts`, which gives the browser tests one fixed librarian account and one fixed book with a copy on loan, and refuses any database whose name doesn't end in `_test`. Run it from `webServer.command` in `playwright.config.ts`, and add `logInAsLibrarian` to `tests/e2e/helpers.ts` (depends on T012)

**Checkpoint**: The database rules pass their tests, and the shared rules are ready.

## Phase 3: User Story 1 - Add a book with its copies (Priority: P1) 🎯 MVP

**Goal**: A librarian adds a book with copies and sees the copy IDs.

**Independent Test**: Add a book with 3 copies and check its details and IDs. Then submit each invalid detail and an ISBN already in use.

### Tests for User Story 1

- [X] T014 [P] [US1] Service tests in `tests/db/create-book.test.ts`: P007-FR01, FR03 and AC2; ISBN-10 against ISBN-13; new, existing and repeated categories; 0 and 100 copies; 20 simultaneous adds of one ISBN (SC-002); 20 simultaneous adds sharing new categories; nothing saved after a failure; and a non-librarian actor refused
- [X] T015 [P] [US1] Action tests in `tests/unit/create-book-action.test.ts`: librarian check first, invalid input never reaches the service, several categories kept, result shape and `values`
- [X] T016 [P] [US1] End-to-end tests in `tests/e2e/add-book.spec.ts` in both languages: success with 3 copy IDs, field errors with kept values, a duplicate ISBN, a double click that creates one book, a cover address without an image showing the placeholder, JavaScript off, and `checkScreen` on the form and the book's page

### Implementation for User Story 1

- [X] T017 [P] [US1] Create `src/server/repositories/books.ts` with `insertBook`, `findBookById`, `findBookByIsbn`, `findCategories`, `ensureCategories` (names in sorted order), `replaceBookCategories` and `lockBookForUpdate`, which US3, US4 and US5 share
- [X] T018 [P] [US1] Create `src/server/repositories/copies.ts` with `createCopies` and `findCopiesWithStatus`
- [X] T019 [US1] Create `src/server/services/books.ts` with the librarian check, `createBook` (T5 in `Engineering/database.md`, research R2), `getManagedBook` and `listCategories` (depends on T009, T017, T018)
- [X] T020 [US1] Create `src/actions/books.ts` with `createBookAction`, marked librarians only (depends on T011, T019)
- [X] T021 [P] [US1] Create `src/components/books/book-cover.tsx` (research R8) and `src/components/books/copy-list.tsx`
- [X] T022 [US1] Create `src/components/books/book-form.tsx` and `src/app/[locale]/manage/books/new/page.tsx`, and send the new message groups to the browser in `src/app/[locale]/layout.tsx` (depends on T002, T003, T020)
- [X] T023 [US1] Create `src/app/[locale]/manage/books/[bookId]/page.tsx` with the details and the copy list (depends on T019, T021)

**Checkpoint**: A librarian can add books and see their copies, in both languages.

## Phase 4: User Story 2 - Only librarians manage the catalogue (Priority: P1)

**Goal**: Nobody else can open or change anything in catalogue management.

**Independent Test**: Open each page and send each change as a visitor, a member and a librarian.

### Tests for User Story 2

- [X] T024 [P] [US2] Tests in `tests/unit/book-access.test.ts` that go through **every** export of `src/actions/books.ts` and `src/server/services/books.ts`, so later additions are covered too: a visitor and a member are refused, and no repository is called
- [X] T025 [P] [US2] End-to-end tests in `tests/e2e/manage-access.spec.ts` in both languages: P007-AC7 for every page, a visitor returning after login, and the header link for each role

### Implementation for User Story 2

- [X] T026 [US2] Add **Manage books**, for librarians only, to `src/components/account-menu.tsx`, linking to `/manage/books`, and fix any gap that T024 and T025 find

**Checkpoint**: P007-AC7 passes. The link opens the not-found page until T031.

## Phase 5: User Story 3 - Find a book and correct it (Priority: P2)

**Goal**: A librarian finds a book by title, author or ISBN and edits it.

**Independent Test**: With several books, find one by part of its title, change its details and see them everywhere.

### Tests for User Story 3

- [X] T027 [P] [US3] Service tests in `tests/db/list-books.test.ts`: partial title, author and ISBN; Arabic variants; `%` and `_` as plain characters; counts with loans and retired copies; retired books hidden and shown; pages, and a page past the end
- [X] T028 [P] [US3] Service tests in `tests/db/update-book.test.ts`: every field, categories replaced, `book.search_text` updated, the ISBN of an active or retired book refused, loans unaffected, a retired book editable, two simultaneous edits where the last save wins, and an unknown book
- [X] T029 [P] [US3] Action tests in `tests/unit/update-book-action.test.ts`, and end-to-end tests in `tests/e2e/edit-book.spec.ts` in both languages: search, edit, an empty result, invalid addresses, and `checkScreen` on the list and form

### Implementation for User Story 3

- [X] T030 [US3] Add `findBooksPage`, `countBooks` and `updateBook` with `DuplicateIsbnError` to `src/server/repositories/books.ts`, and `listBooks` and `updateBook` to `src/server/services/books.ts` (research R2, R4)
- [X] T031 [US3] Create `src/components/books/book-search.tsx`, a plain GET form, and `src/app/[locale]/manage/books/page.tsx` with the list and page links (depends on T030)
- [X] T032 [US3] Add `updateBookAction` to `src/actions/books.ts`, create `src/app/[locale]/manage/books/[bookId]/edit/page.tsx` with the form from T022, and link to it from the book's page (depends on T030)

**Checkpoint**: Librarians can find and correct any book.

## Phase 6: User Story 4 - Add more copies (Priority: P2)

**Goal**: A librarian adds copies to an existing book.

**Independent Test**: Add 2 copies to a book with 3 and check for 5 different IDs.

### Tests for User Story 4

- [X] T033 [P] [US4] Service tests in `tests/db/add-copies.test.ts`: existing IDs unchanged, simultaneous adds, a retired book refused, and an unknown book
- [X] T034 [P] [US4] Action tests in `tests/unit/copy-actions.test.ts` for `addCopiesAction` (0, 101, fractions, Arabic-Indic digits), and end-to-end tests in `tests/e2e/copies.spec.ts` in both languages

### Implementation for User Story 4

- [X] T035 [US4] Add `addCopies` to `src/server/services/books.ts` (T6) and `addCopiesAction` to `src/actions/books.ts`
- [X] T036 [US4] Create `src/components/books/add-copies-form.tsx` and show it on `src/app/[locale]/manage/books/[bookId]/page.tsx` for books that aren't retired (depends on T035)

**Checkpoint**: Copies can be added at any time.

## Phase 7: User Story 5 - Retire a copy or a book (Priority: P2)

**Goal**: A librarian retires what the library no longer lends, but never something on loan.

**Independent Test**: Retire a free copy and a free book. Then try a copy on loan, and its book.

### Tests for User Story 5

- [X] T037 [P] [US5] Service tests in `tests/db/retire.test.ts`: P007-AC6, FR05 and FR06; a returned loan doesn't block; retiring twice; loan history kept; a book refused as a whole; a borrow racing a retire of the same copy, with the borrow written as SQL that locks the copy (SC-003); and adding copies while the book is being retired
- [X] T038 [P] [US5] Extend `tests/unit/copy-actions.test.ts` with `retireCopyAction` and `retireBookAction`, and create `tests/e2e/retire.spec.ts` in both languages: confirmation first, refusal with the reason, the retired marks, JavaScript off, and `checkScreen`

### Implementation for User Story 5

- [X] T039 [P] [US5] Add `lockCopyForUpdate`, `lockCopiesOfBookForUpdate`, `hasActiveLoan` and `retireCopies` to `src/server/repositories/copies.ts`, and `setBookRetired` to `src/server/repositories/books.ts`, for `book.retired_at` and `copy.retired_at` in `data-model.md`
- [X] T040 [US5] Add `retireCopy` (T7) and `retireBook` (T8) to `src/server/services/books.ts`, and both actions to `src/actions/books.ts` (depends on T039)
- [X] T041 [US5] Create `src/components/books/confirm-action.tsx` with `<details>` (research R7), and use it in `src/components/books/copy-list.tsx` and on the book's page (depends on T040)

**Checkpoint**: P007-AC6 passes, also under simultaneous requests.

## Phase 8: User Story 6 - Restore a retired book (Priority: P3)

**Goal**: A retired book can come back.

**Independent Test**: Retire a book with 3 copies, add its ISBN again, accept the offer and add 2 copies.

### Tests for User Story 6

- [X] T042 [P] [US6] Service tests in `tests/db/restore-book.test.ts`: P007-AC8, the offer naming the retired book, details and loans kept, old copies still retired, new IDs for new copies, two simultaneous restores, and a book that isn't retired
- [X] T043 [P] [US6] Action tests in `tests/unit/restore-book-action.test.ts`, including `retiredBook` in a failed add, and end-to-end tests in `tests/e2e/restore-book.spec.ts` in both languages

### Implementation for User Story 6

- [X] T044 [US6] Add `restoreBook` to `src/server/repositories/books.ts` and `src/server/services/books.ts` (research R10), return `retiredBook` from `createBook`, and add `restoreBookAction` to `src/actions/books.ts`
- [X] T045 [US6] Show the offer in `src/components/books/book-form.tsx`, and **Restore** on the page of a retired book (depends on T044)

**Checkpoint**: P007-AC8 passes.

## Phase 9: Polish & Cross-Cutting Concerns

- [X] T046 Extend `tests/db/seed.test.ts`, then add about 20 Arabic and English books in `prisma/sample-books.ts`, `--sample-books` to `prisma/seed.ts` and `db:seed:sample` to `package.json` (research R12)
- [X] T047 Measure the service's list with 50,000 books in `mini_library_test`: a common term, a rare term, one letter with retired books, and the last page. Record the times under R4 in `specs/003-catalogue-management/research.md` and remove the books (SC-005)
- [X] T048 [P] Update `Engineering/database.md`: T5 (`ON CONFLICT`), the restore operation, the new checks and the copy-ID function
- [X] T049 [P] Add the management pages and `pnpm db:seed:sample` to `README.md`
- [X] T050 Run `pnpm lint`, `pnpm typecheck`, `pnpm test:unit`, `pnpm test:db` and `pnpm test:e2e` (scripts in `package.json`), and fix every failure
- [ ] T051 Do every manual scenario in `specs/003-catalogue-management/quickstart.md` in both languages, including the keyboard check
- [ ] T052 Ask an Arabic reader to review the new text in `messages/ar.json`
- [X] T053 Set the status of phase 03 in `phases/README.md`

## Dependencies & Execution Order

### Phase Dependencies

- **Setup** → **Foundational** → user stories → **Polish**
- T001 blocks every task that runs database or browser tests.

### User Story Dependencies

| Story | Needs | Why |
|-------|-------|-----|
| US1 Add a book | Foundational | |
| US2 Librarians only | US1 | It needs pages and actions to protect. The checks themselves are built into US1 |
| US3 Find and edit | US1 | Reuses the form and the book's page |
| US4 Add copies | US1 | Extends the book's page |
| US5 Retire | US4 | Its tests race adding copies against retiring, and extend `tests/unit/copy-actions.test.ts` |
| US6 Restore | US5 | Needs a retired book, and adds copies afterwards |

US3 doesn't depend on US4 or US5, nor they on it.

### Shared files

`src/server/services/books.ts`, `src/actions/books.ts`, both repositories, the book's page and the message files are changed by several stories. Tasks that touch them must not run at the same time.

## Parallel Opportunities

- Setup: T002 and T003
- Foundational: T008, T009 and T010 while the database tasks run
- In each story, its test tasks, because they are in different files

### Example: User Story 1

```text
Together: T014, T015, T016 (tests)
Then together: T017, T018, T021
Then in order: T019 → T020 → T022, T023
```

## Implementation Strategy

1. **MVP**: Phases 1 to 4. Librarians, and only they, can add books with copies.
2. **Daily work**: US3, US4 and US5, in that order. Each can be shown on its own.
3. **Recovery**: US6.
4. **Finish**: sample books, measurement, documents and the full checks.

Stop at each checkpoint and run that story's tests before going on.
