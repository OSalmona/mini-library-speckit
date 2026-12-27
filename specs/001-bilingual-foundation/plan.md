# Implementation Plan: Bilingual Foundation

**Branch**: `001-bilingual-foundation` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Turn the Next.js scaffold into a bilingual app shell (Arabic by default, right to left, remembered language switch, localised not-found and error pages) and add the base every later phase uses: database, transactions, email, validated settings, lint boundaries, tests and CI.

The locale lives in the URL. `next-intl` reads it through `next/root-params`, so pages stay prerendered. A small `proxy.ts` of our own chooses the language for addresses that name none, and only the language switcher writes the language cookie. Reasons are in [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5 (strict), Node.js 26, pnpm 12

**Primary Dependencies**: Next.js 16.5.3 (App Router, Cache Components on), React 19.3, next-intl 4.17, Tailwind CSS 4.3, shadcn/ui, Zod 4, Prisma 7 with `@prisma/adapter-pg` (T410), Nodemailer 11

**Storage**: PostgreSQL 18 (T410), with the `citext` and `pg_trgm` extensions. No tables in this phase.

**Testing**: Vitest 5 (unit and database), Playwright 1.66 (Chromium, Firefox, WebKit), `@axe-core/playwright` 4.14. No TDR names these tools; [research R9](./research.md#r9-test-tools) justifies them.

**Target Platform**: Linux server; Chrome, Edge and Firefox 111+ and Safari 16.4+

**Project Type**: Web application, one Next.js codebase

**Performance Goals**: No target in the spec. Shell pages are prerendered.

**Constraints**: WCAG 2.2 AA; 360 px minimum width; light theme only; logical CSS utilities only; no Route Handlers; no email leaves the local environment

**Scale/Scope**: One home page plus not-found and error pages, two locales, one branch library

No NEEDS CLARIFICATION items remain.

## Constitution Check

*GATE: checked before Phase 0 and again after Phase 1 design.*

| Principle | Before | After design | Evidence |
|-----------|--------|--------------|----------|
| I. Traceable | Pass | Pass | Requirements cite P001 and TDR IDs. T410 was accepted on 2026-12-27. FR-021 to FR-023 now trace to P001-FR07 to FR09. |
| II. Layers | Approved exception | Approved exception | ESLint rules follow the import table in `Engineering/architecture.md` §4. See Complexity Tracking for `setLocaleAction`. |
| III. Data integrity | Pass | Pass | `runInTransaction` sets `READ COMMITTED` and retries per T210-R7. No business data exists yet. |
| IV. Boundaries | Pass | Pass | The language action is marked public and parses its input with Zod, including a same-site check on the return path. Settings are validated at startup. Logs omit addresses and secrets. |
| V. Arabic and English | Pass | Pass | Catalogue parity test, lint rule for physical utilities, explicit Arabic-Indic digits, and tests in both locales at 360 px. |
| VI. Tests | Pass | Pass | Real PostgreSQL with a forced deadlock. No `BR-nn` applies in this phase. |
| VII. Simplicity | Pass | Pass | No new datastore or service, no experimental flags, no `next-intl` middleware. |

## Project Structure

### Documentation (this feature)

```text
specs/001-bilingual-foundation/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── routing-and-locale.md
│   ├── shared-modules.md
│   └── environment-and-checks.md
├── checklists/requirements.md
└── tasks.md                  # created by /speckit-tasks
```

### Source Code (repository root)

```text
messages/{ar,en}.json
prisma/
├── schema.prisma             # generator and datasource, no models yet
└── migrations/<timestamp>_enable_extensions/migration.sql
prisma.config.ts
docker-compose.yml            # db, mailpit
.env.example
.env.test                     # committed, local-only values
.github/workflows/ci.yml
vitest.config.mts
playwright.config.ts
components.json               # shadcn/ui, rtl enabled
src/
├── proxy.ts                  # language for addresses without one
├── instrumentation.ts        # loads env.ts at startup
├── app/
│   ├── globals.css
│   ├── global-error.tsx
│   └── [locale]/
│       ├── layout.tsx        # root layout: lang, dir, fonts, header
│       ├── page.tsx
│       ├── not-found.tsx
│       ├── error.tsx
│       ├── [...rest]/page.tsx          # unknown addresses → notFound()
│       └── e2e-error/page.e2e.tsx      # built only for end-to-end tests
├── actions/locale.ts
├── components/
│   ├── ui/button.tsx
│   ├── site-header.tsx
│   ├── main-nav.tsx
│   └── language-switcher.tsx
├── i18n/{routing,request,navigation,formats,locale-path}.ts
├── lib/
│   ├── action-result.ts
│   ├── digits.ts
│   └── schemas/{errors,locale}.ts
├── generated/prisma/         # git-ignored
└── server/
    ├── env.ts
    ├── env-schema.ts         # the rules for env.ts, testable on their own
    ├── db.ts
    ├── email/send.ts
    └── repositories/transaction.ts
tests/
├── unit/
├── db/
├── lint/                     # code samples that must fail lint
├── e2e/
└── setup/
```

`src/app/layout.tsx`, `src/app/page.tsx` and the starter SVGs in `public/` are removed. A layout above `[locale]` would stop `locale` from being a root parameter.

**Structure Decision**: One Next.js project, following the folder layout in `Engineering/architecture.md` §3. `src/i18n/` and `tests/` are the only additions to it.

## Implementation Order

[tasks.md](./tasks.md) defines the order: setup, the localised page frame, User Stories 1 to 3, then the database, email and quality checks of User Story 4. Story 4 needs only the setup phase, so it can run in parallel.

## Risks to Check Early

| Risk | Check |
|------|-------|
| Prisma 7 may refuse to generate a client with no models | Try it in T047; use the CLI option for schemas without models if needed. |
| The shape of deadlock errors differs between Prisma queries and raw SQL | The database test forces a real deadlock through raw SQL. Phase 02 repeats it with Prisma model queries, once a model exists. |
| An error thrown in `register()` may not stop the server | Start with a missing setting; if the server stays up, exit the process explicitly. |
| Not-found pages could return status 200 if streaming has started | An end-to-end test asserts status 404. |
| Prisma may block `migrate reset` when an AI agent runs it | If so, ask the project owner for consent. Never bypass it silently. |
| Docker wasn't running when this plan was written | Start it before the database tasks (T048). |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| `setLocaleAction` calls no service (Principle II, T310-R8) | It only writes a cookie, which services may not do (T310-R1). No data or business rule is involved. | A service that does nothing would add a file without a purpose. Writing the cookie in the browser would bypass the action layer. |

The project owner approved this exception on 2026-12-27. It ends in phase 02, when the action also calls a service to save the language on the account.
