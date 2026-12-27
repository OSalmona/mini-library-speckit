# Phase 01 — Foundation

| Field | Value |
|-------|-------|
| Depends on | — (the Next.js scaffold exists) |
| PRD | [P001](../prds/P001-product-overview.md) |
| TDRs | T100, T110, T200, T300, T310, T400, T600, T700 (local and CI parts), T800 |

## Goal
A visitor opens the app in Arabic, can switch to English, and the choice is remembered. Behind it, every later phase has a working database, layers, tests and CI to build on.

## In scope
- **P001-FR01, FR02, FR03, FR05**: Arabic by default, English on request, right-to-left layout, usable at 360 px.
- **P001-FR06**: a shared helper that converts Arabic-Indic digits to 0-9. Later phases apply it to their fields.
- App shell: header, navigation, language switcher, and not-found and error pages.
- Local services: PostgreSQL and Mailpit in `docker-compose.yml`.
- Prisma with a first migration enabling `citext` and `pg_trgm`, and `runInTransaction` with retries (T210-R7).
- Validated environment (`env.ts`, `.env.example`), the shared action result type and `toFieldErrors()`.
- The email sending module, tested against Mailpit.
- ESLint import boundaries (T310-R12) and a check for physical left/right utilities (T110-R1).
- Unit, database and end-to-end test setup; a missing-message-key check; GitHub Actions for pull requests.

## Not in this phase
- Business tables: each phase adds the tables it needs.
- Saving the language on the account (phase 02).
- Production Docker files and deployment (phase 10).

## Acceptance
P001 has no numbered acceptance criteria, so check these:
- `/` opens the Arabic UI, right-to-left, whatever the browser language.
- Switching to English persists on the next visit.
- A missing message key, or an import that breaks a layer boundary, fails CI.
- A test proves `runInTransaction` rolls back on error and retries on a deadlock.

## Planning notes
- Read the guides in `node_modules/next/dist/docs/` first, as `AGENTS.md` requires.
- The end-to-end and unit test tools aren't named in any TDR. Choose them in the plan and justify the choice.

## Prompts

```text
/speckit-specify Phase 01 Foundation, from phases/01-foundation.md and prds/P001-product-overview.md. Deliver the bilingual app shell: Arabic by default with right-to-left layout, a language switch that is remembered, and screens usable from 360 px. Include the project foundation listed under "In scope". Cite P001 requirement IDs. Exclude everything under "Not in this phase".
```

```text
/speckit-plan Follow phases/01-foundation.md, the accepted TDRs in tdrs/ (T100, T110, T200, T210, T300, T310, T400, T600, T700, T800) and Engineering/architecture.md as fixed technical context.
```
