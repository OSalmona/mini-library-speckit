---
description: "Task list for the Bilingual Foundation feature"
---

# Tasks: Bilingual Foundation

**Input**: [Design documents](./)

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Included, because FR-018 to FR-021 and Constitution VI require them. Write each story's tests first and see them fail before implementing.

**Organization**: Tasks are grouped by user story, so each story can be built and tested on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on unfinished tasks)
- **[Story]**: The user story the task belongs to
- Before writing Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (`AGENTS.md`)

---

## Phase 1: Setup

**Purpose**: Dependencies, tools and a clean starting point

- [x] T001 Confirm the project owner has accepted `tdrs/T410-prisma-7-and-postgresql-18.md`; when they have, set its status to `Accepted` there and in `tdrs/README.md`. Stop here until they do
- [x] T002 Add dependencies with pnpm in `package.json`: `next-intl`, `zod`, `server-only`, and dev dependencies `vitest`, `@playwright/test`, `@axe-core/playwright`; raise `@types/node` to `^26`; approve required install scripts in `pnpm-workspace.yaml`
- [x] T003 [P] Remove the starter SVGs `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg` and `public/window.svg`
- [x] T004 [P] Create `vitest.config.mts` with separate `unit` and `db` projects, the `@/` alias and a `server-only` stub in `tests/setup/server-only.ts`
- [x] T005 Add the scripts `typecheck` (generate route types, then `tsc --noEmit`), `test:unit`, `test:db` and `test:e2e` to `package.json` per `contracts/environment-and-checks.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The localised page frame and the end-to-end test setup that User Stories 1-3 share

**⚠️ CRITICAL**: User Stories 1-3 can't start until this phase is complete. User Story 4 needs only Phase 1.

- [x] T006 [P] Create `src/i18n/formats.ts` with the `integer` and `dateLong` formats per `contracts/shared-modules.md`, setting Arabic-Indic digits explicitly for `ar` (research R7)
- [x] T007 [P] Create `messages/ar.json` and `messages/en.json` with the product name, page metadata and skip-link text
- [x] T008 [P] Create `src/i18n/routing.ts` (locales `ar` and `en`, default `ar`, always prefixed, `localeDetection: false`, `localeCookie: false`) and `src/i18n/navigation.ts`
- [x] T009 Create `src/i18n/request.ts`: read `locale` from `next/root-params`, honour an explicit locale, call `notFound()` for unknown values, and set messages, formats and the `Africa/Cairo` time zone (depends on T006-T008)
- [x] T010 Add typed locales, messages and formats in `src/i18n/types.d.ts`, so unknown keys fail typecheck (depends on T009)
- [x] T011 Register the next-intl plugin in `next.config.ts` and add `e2e.tsx` to `pageExtensions` only when `E2E=1`, keeping the existing options (depends on T009)
- [x] T012 Replace the dark-mode rules in `src/app/globals.css` with one light theme and `color-scheme: light`, and use the IBM Plex font variables (FR-022)
- [x] T013 Replace `src/app/layout.tsx` and `src/app/page.tsx` with the root layout `src/app/[locale]/layout.tsx` and a minimal `src/app/[locale]/page.tsx`: `lang`, `dir`, IBM Plex fonts, `generateStaticParams`, translated metadata and the message provider (depends on T009-T012)
- [X] T014 [P] Create `playwright.config.ts` with Chromium, Firefox and WebKit projects, run against a production build with `E2E=1`; confirm that the start command works with `output: "standalone"`
- [x] T015 [P] Create shared helpers in `tests/e2e/helpers.ts`: a WCAG 2.2 AA axe check, a horizontal-overflow check, and the 360 px and desktop viewports

**Checkpoint**: `/ar` and `/en` render with the correct language and direction, and Playwright starts.

---

## Phase 3: User Story 1 - Arabic from the first visit (Priority: P1) 🎯 MVP

**Goal**: A first-time visitor sees an Arabic, right-to-left app shell that is usable from 360 px.

**Independent Test**: Open `/` in clean browsers that prefer Arabic, English and French, at 360 px and desktop width.

### Tests for User Story 1

- [x] T016 [P] [US1] Write `tests/e2e/first-visit.spec.ts`: `/` opens `/ar` for each browser preference, `lang` and `dir` are correct in both locales, and a path without a locale keeps its query when redirected
- [x] T017 [P] [US1] Write `tests/e2e/shell.spec.ts`: header, navigation, skip link and `aria-current` in both locales, no overflow at 360 px, no axe violations, and a light theme when the device prefers dark
- [x] T018 [P] [US1] Write `tests/unit/formats.test.ts`: `integer` and `dateLong` match the table in `contracts/shared-modules.md` for both locales

### Implementation for User Story 1

- [x] T019 [US1] Create `src/proxy.ts`: redirect (307) addresses without a supported locale to `ar`, keep path and query, never read `Accept-Language`, and skip only the paths listed in `contracts/routing-and-locale.md`
- [x] T020 [P] [US1] Add the home and navigation messages to `messages/ar.json` and `messages/en.json`
- [x] T021 [P] [US1] Create `src/components/main-nav.tsx` with the home link only and `aria-current="page"` (FR-009)
- [x] T022 [US1] Create `src/components/site-header.tsx` with the product name and navigation, then add it, the skip link and `<main>` to `src/app/[locale]/layout.tsx` (depends on T020, T021)
- [x] T023 [US1] Build the short welcome page in `src/app/[locale]/page.tsx` (depends on T020)

**Checkpoint**: T016-T018 pass in all three engines. This is the MVP.

---

## Phase 4: User Story 2 - Switch language and have it remembered (Priority: P1)

**Goal**: Visitors switch language from any page, stay on that page, and get the same language next time.

**Independent Test**: Switch to English, reopen the browser with its saved cookies, open `/`, and see `/en`. Repeat for Arabic.

### Tests for User Story 2

- [x] T024 [P] [US2] Write `tests/unit/locale-schema.test.ts`: valid and invalid locales, and return paths including `//host`, a full URL, a backslash and a path without a leading `/`
- [x] T025 [P] [US2] Write `tests/unit/set-locale-action.test.ts`: result shape for an invalid locale, the fallback for an invalid return path, and the cookie attributes
- [x] T026 [P] [US2] Write `tests/e2e/language-switch.spec.ts`: path and query are kept, the choice survives a new browser session, switching back works, a shared link leaves the choice unchanged, an invalid cookie means Arabic, the switcher works by keyboard, and it works without JavaScript

### Implementation for User Story 2

- [x] T027 [P] [US2] Create `src/lib/action-result.ts` with `FieldErrors` and `ActionResult` per `contracts/shared-modules.md`
- [x] T028 [P] [US2] Write `tests/unit/to-field-errors.test.ts`, then create `src/lib/schemas/errors.ts` with `toFieldErrors()` per `contracts/shared-modules.md`
- [x] T029 [US2] Create `src/lib/schemas/locale.ts`, enforcing `data-model.md` `Language preference.Allowed values` and the `returnTo` rule in `contracts/routing-and-locale.md`
- [x] T030 [US2] Create the public action `setLocaleAction` in `src/actions/locale.ts`, writing the cookie defined by `data-model.md` `Language preference.Cookie`, `Language preference.Lifetime` and `Language preference.Written by`; mark it as public in a comment (depends on T027-T029)
- [x] T031 [US2] Read the remembered choice in `src/proxy.ts` per `data-model.md` `Language preference.Read by` and `Language preference.Allowed values`
- [x] T032 [P] [US2] Set up shadcn/ui with its RTL option in `components.json`, add only `src/components/ui/button.tsx`, and check that `src/app/globals.css` still has no dark theme
- [x] T033 [P] [US2] Add the switcher and validation messages to `messages/ar.json` and `messages/en.json`
- [x] T034 [US2] Create `src/components/language-switcher.tsx` as a form that submits the current path and query, with the target language's own name marked with its `lang`; add it to `src/components/site-header.tsx` inside the `Suspense` boundary that Cache Components needs (depends on T030, T032, T033)

**Checkpoint**: T024-T026 pass, and User Story 1 still passes.

---

## Phase 5: User Story 3 - Clear pages when something goes wrong (Priority: P2)

**Goal**: Broken links and unexpected failures show a clear page in the visitor's language with a way forward.

**Independent Test**: Open an unknown address and the deliberate-failure page in each language.

### Tests for User Story 3

- [x] T035 [P] [US3] Write `tests/e2e/not-found.spec.ts`: `/ar/unknown`, `/en/unknown`, `/fr/books` and `/unknown.txt` show the right language with status 404 and a home link; include axe and 360 px checks, and the switcher
- [x] T036 [P] [US3] Write `tests/e2e/error-page.spec.ts`: the failure page shows translated text, retry and a home link in both locales, never shows the thrown message, and passes axe and 360 px checks; include the switcher

### Implementation for User Story 3

- [x] T037 [US3] Add the not-found and error messages to `messages/ar.json` and `messages/en.json`
- [x] T038 [P] [US3] Create `src/app/[locale]/not-found.tsx` and `src/app/[locale]/[...rest]/page.tsx`, which calls `notFound()`
- [x] T039 [P] [US3] Create `src/app/[locale]/error.tsx` using `retry()`, and pass its messages through the provider in `src/app/[locale]/layout.tsx`
- [x] T040 [P] [US3] Create `src/app/global-error.tsx` with its own document, styles, language from the address and an Arabic fallback; test in `tests/unit/global-error.test.tsx` that it shows Arabic, English and the fallback, and never the error message
- [x] T041 [US3] Create `src/app/[locale]/e2e-error/page.e2e.tsx`, which throws at request time, and confirm that a build without `E2E=1` doesn't contain the route (depends on T039)

**Checkpoint**: T035 and T036 pass, and User Stories 1 and 2 still pass.

---

## Phase 6: User Story 4 - A dependable base for later phases (Priority: P2)

**Goal**: A contributor can set up the project from its instructions, and automated checks reject changes that break the rules.

**Independent Test**: Set up from a clean checkout, run every check, then break each rule once and see it rejected.

### Services, settings and database

- [x] T042 [US4] Add `prisma@^7`, `@prisma/client@^7`, `@prisma/adapter-pg@^7`, `nodemailer` and their types to `package.json`, and approve required install scripts in `pnpm-workspace.yaml`
- [x] T043 [P] [US4] Create `docker-compose.yml` with `postgres:18` and `axllent/mailpit:v1.35`, health checks, a data volume in the location PostgreSQL 18 expects, and ports on `127.0.0.1` only
- [x] T044 [P] [US4] Create `.env.example` and `.env.test` per `contracts/environment-and-checks.md`, and allow `.env.test` in `.gitignore`
- [x] T045 [P] [US4] Write `tests/unit/env.test.ts`: missing and malformed settings are named without values, SMTP user and password come together, and non-local SMTP hosts are refused outside production
- [x] T046 [US4] Create `src/server/env.ts` and `src/server/env-schema.ts`, and `src/instrumentation.ts` that loads it at startup; confirm that the server exits when a setting is missing; make the server in `playwright.config.ts` load `.env.test` (depends on T044, T045)
- [x] T047 [US4] Create `prisma/schema.prisma` (no models) and `prisma.config.ts`, git-ignore `src/generated/`, and add the `postinstall` client generation, `services:up` and `db:migrate` scripts to `package.json` (depends on T042-T044)
- [x] T048 [US4] Create the migration `prisma/migrations/<timestamp>_enable_extensions/migration.sql` for `citext` and `pg_trgm`, citing T200-R10 and T200-R12 (depends on T047)
- [x] T049 [US4] Create the single Prisma Client in `src/server/db.ts`, importing `server-only` (depends on T046, T047)

### Shared modules

- [x] T050 [P] [US4] Write `tests/unit/digits.test.ts` from the table in `contracts/shared-modules.md`, then create `src/lib/digits.ts`
- [x] T051 [US4] Create `tests/setup/db.ts`: load `.env.test`, refuse any database whose name doesn't end in `_test`, and reset it once per run (depends on T048)
- [x] T052 [US4] Write `tests/db/migration.test.ts` (both extensions exist) and `tests/db/transaction.test.ts`: commit, rollback on error, isolation level, a forced deadlock through raw SQL (Prisma model queries need a model, so phase 02 adds that case), a `loan_one_active_per_copy` violation, no retry for other errors, and exhausted retries (depends on T049, T051)
- [x] T053 [US4] Create `runInTransaction` and `TransactionConflictError` in `src/server/repositories/transaction.ts`, importing `server-only`, until T052 passes
- [x] T054 [US4] Write `tests/db/email.test.ts`: a message arrives in Mailpit, and an unreachable server returns `{ ok: false }` and logs no address, content or credentials (depends on T043, T044)
- [x] T055 [US4] Create `sendEmail` in `src/server/email/send.ts`, importing `server-only`, until T054 passes (depends on T046)

### Quality checks

- [x] T056 [P] [US4] Write `tests/lint/rules.test.ts` with inline code samples: every forbidden import in `Engineering/architecture.md` §4 by alias and by relative path, Nodemailer and Prisma outside their allowed files, physical utilities with and without variants, a file in `src/server/` without `server-only`, and allowed code that must pass
- [x] T057 [US4] Add the layer, physical-utility and `server-only` rules to `eslint.config.mjs` until T056 passes, with a complete import list per folder (research R12)
- [x] T058 [P] [US4] Create `tests/unit/messages.test.ts`: identical keys, no empty messages, and no bare `{x, number}` or `#` in `messages/ar.json`; include failing samples that prove the check works
- [x] T059 [US4] Create `.github/workflows/ci.yml` with the parallel `static`, `database` and per-engine `e2e` jobs in `contracts/environment-and-checks.md`, using read-only permissions (depends on T048, T057, T058)
- [x] T060 [US4] Rewrite the setup and scripts sections of `README.md` to cover every step from a clean checkout, following `quickstart.md`

**Checkpoint**: Lint, typecheck, unit and database tests pass locally, and each deliberate violation fails.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T061 Run all automated checks in `specs/001-bilingual-foundation/quickstart.md` together, with end-to-end tests in all three engines, and fix any failure
- [ ] T062 Do the manual scenarios in `specs/001-bilingual-foundation/quickstart.md` in both languages, including the keyboard and 360 px checks, and time a clean setup against SC-006
- [ ] T063 [P] Ask an Arabic reader to review `messages/ar.json`, and apply their corrections
- [x] T064 [P] Add the accessibility, light-theme and browser requirements (FR-021 to FR-023) to `prds/P001-product-overview.md`
- [ ] T065 Check the app once in Safari 16.4 and version 111 of Chrome, Edge and Firefox, and record the result in `specs/001-bilingual-foundation/quickstart.md`
- [ ] T066 After the pull request is opened, confirm that every job in `.github/workflows/ci.yml` passes, then update the phase status in `phases/README.md`

---

## Dependencies & Execution Order

```text
Phase 1 Setup ─┬─► Phase 2 Foundational ─► US1 ─► US2 ─► US3 ─┐
               └─► US4 (T042-T058) ───────────────────────────┴─► T059 ─► Phase 7
```

- **US1** needs Phase 2.
- **US2** extends the header and proxy from US1 (T019, T022).
- **US3** pages need only Phase 2 and the proxy (T019). The switcher checks in T035 and T036 also need US2.
- **US4** needs only Phase 1. T058 needs the catalogues from T007, and T059 needs the end-to-end tests to exist.
- From T046 on, the app needs valid settings to start, so the Playwright server must load `.env.test`.
- T063 and T065 need people or browsers outside this repository.

### Shared files

These files change in several tasks, so tasks marked [P] that touch the same one must not run together: `messages/*.json` (T007, T020, T033, T037), `package.json` (T002, T005, T032, T042, T047), `pnpm-workspace.yaml` (T002, T042), `playwright.config.ts` (T014, T046), `src/app/globals.css` (T012, T032), `src/components/site-header.tsx` (T022, T034), `src/proxy.ts` (T019, T031) and `src/app/[locale]/layout.tsx` (T013, T022, T039).

---

## Parallel Examples

```text
Phase 2:  T006, T007, T008   then T014, T015 beside T009-T013
US1:      T016, T017, T018   then T020, T021
US2:      T024, T025, T026   then T027, T028, T032, T033
US3:      T035, T036         then T038, T039, T040 after T037
US4:      T043, T044, T045   and T050, T056, T058
```

US4 can also run beside US1-US3.

---

## Implementation Strategy

1. **MVP**: Phases 1 and 2, then US1: an Arabic app shell that can be shown on its own.
2. **US2**: adds switching and the remembered choice. Both P1 stories are then complete.
3. **US3**, then **US4**. With two people, one can start US4 right after Phase 1.
4. **Phase 7**, then the pull request. Phase 02 of the project needs all four stories.

Stop at each checkpoint and confirm that the story works before going on.
