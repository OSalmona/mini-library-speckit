# Implementation Plan: User Authentication

**Branch**: `002-user-authentication` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

## Summary

Add accounts to the bilingual shell: registration, email verification, login with lockout, password reset, logout, a 30-minute idle timeout, limits per network address, and the first librarian.

Better Auth handles passwords, sessions and links. Our auth service calls it directly, with no HTTP route, and adds the library's rules. The proxy keeps active sessions alive, because pages can't set cookies. Reasons are in [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5 (strict), Node.js 26, pnpm 12

**Primary Dependencies**: Next.js 16.5.3 (Cache Components on), React 19.3, next-intl 4.17, Zod 4, Prisma 7, Nodemailer 11. New: `better-auth` and `@better-auth/core` 1.7.32 (exact versions), and `tsx` for development

**Storage**: PostgreSQL 18. New tables: `user`, `session`, `account`, `verification`, `auth_rate_limit`

**Testing**: Vitest (unit, and database tests on real PostgreSQL), Playwright in three browser engines, axe

**Target Platform**: Linux server behind Caddy; the browsers in P001-FR09

**Project Type**: Web application, one Next.js codebase

**Performance Goals**: No target in the spec. Page shells stay prerendered; only the session-dependent parts wait for the request.

**Constraints**: No Better Auth HTTP handler (T500-R2); forms work without JavaScript (T300-R9); no personal data in logs; WCAG 2.2 AA; 360 px

**Scale/Scope**: One branch, 5 pages, 7 actions, 2 emails, 1 setup command

No NEEDS CLARIFICATION items remain.

## Constitution Check

*GATE: checked before Phase 0 and again after Phase 1 design.*

| Principle | Before | After design | Evidence |
|-----------|--------|--------------|----------|
| I. Traceable | Pass | Pass | Requirements cite P002, P001 and TDR IDs. New owner decisions are P002-D17 and D18. |
| II. Layers | Approved exception | Approved exception | Rules are in services and lint enforces the boundaries. The proxy extends sessions: see Complexity Tracking. |
| III. Data integrity | Pass | Pass (constitution 1.1.0) | Every BR has a unique index and check. Registration and reset are atomic, in Better Auth's transactions, which Principle III now allows. |
| IV. Boundaries | Pass | Pass | Every action validates input and is marked public or protected. Personal fields never leave the database layer. Return addresses stay on this site. |
| V. Arabic and English | Pass | Pass | All text and emails come from the catalogues. Number fields accept both digit sets. |
| VI. Tests | Pass | Pass | BR-07, BR-10, BR-11 and T510-R10 run on real PostgreSQL. Every action is tested. |
| VII. Simplicity | Pass | Pass | No new datastore, service or experimental flag. |

The project owner approved the exception and the amendment on 2026-12-28.

## Project Structure

### Documentation (this feature)

```text
specs/002-user-authentication/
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
.env.example *, .env.test *
eslint.config.mjs *
package.json *                      # dependencies and db:seed
prisma/
├── schema.prisma *
├── seed.ts                         # first librarian
└── migrations/<timestamp>_authentication/migration.sql
src/
├── proxy.ts *                      # also extends sessions
├── actions/{auth.ts, locale.ts *}
├── app/[locale]/
│   ├── layout.tsx *                # verification notice, message groups
│   ├── {register,login,forgot-password,reset-password,verify-email}/page.tsx
│   └── {e2e-member,e2e-librarian}/page.e2e.tsx
├── components/
│   ├── site-header.tsx *
│   ├── account-menu.tsx
│   ├── verification-notice.tsx
│   ├── auth/                       # one form per page
│   └── ui/                         # input, label, field error
├── lib/
│   ├── client-ip.ts
│   └── schemas/auth.ts
└── server/
    ├── auth.ts                     # Better Auth instance and outbox
    ├── session.ts                  # getCurrentUser, requireMember, requireLibrarian
    ├── security-log.ts
    ├── env-schema.ts *
    ├── email/{send.ts *, templates/{verify-email,reset-password}.ts}
    ├── services/{auth,users}.ts
    └── repositories/{users,auth-rate-limit}.ts
tests/{unit,db,lint,e2e}/
```

**Structure Decision**: The layout in `Engineering/architecture.md` §3. `session.ts` and `security-log.ts` are the only server files it doesn't mention.

## Implementation Order

1. **T500-Q1 check**: schema, migration and `auth.ts`, then prove every flow on PostgreSQL from real Server Actions and the proxy. Stop and ask the project owner if a flow fails.
2. **Shared base**: settings, lint rules, repositories, limits, security log, session helpers, form components.
3. **User Stories 1 and 2**: register, log in, log out, idle timeout.
4. **User Story 5**: lockout and limits. Login must not ship without it.
5. **User Stories 3 and 4**: verification and reset.
6. **User Stories 6 and 7**: account language and the librarian.
7. **Documents**: correct `Engineering/database.md` (T10, T11, verification tokens) and `Engineering/architecture.md` (import table, `forbidden()`).

## Risks to Check Early

| Risk | Check |
|------|-------|
| `nextCookies()` or the proxy may not set cookies as expected | Step 1, in a real browser, including login straight after a session expires |
| A failed reset may not roll back on PostgreSQL | Force a failure after the password change and check nothing changed |
| 20 simultaneous registrations may exceed Prisma's transaction wait time, since hashing happens inside | The SC-003 test; raise the adapter's limits only if it fails |
| Importing `auth.ts` outside Next.js may fail in tests | Try it in the first database test |
| End-to-end tests share the per-address limits | Give each test its own `X-Forwarded-For` value |
| Docker wasn't running when this plan was written | Start it before step 1 |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| The proxy extends the session, but Principle II says every state change is a Server Action | P002-FR18 counts opening a page as activity, and pages can't set cookies. The proxy only calls one service function. | Extending only in actions would log out people who are browsing. Any sliding timeout has to write during page requests. |

The project owner approved this exception on 2026-12-28. [T520](../../tdrs/T520-session-refresh-and-auth-transactions.md) records it, with Better Auth's transactions, and must be accepted before T008.

**Constitution amendment 1.1.0** (for the pull request)

- **Change**: Principle III now allows transactions that Better Auth's adapter opens for its own tables.
- **Reason**: T500 makes Better Auth the owner of those tables, and its adapter can't join `runInTransaction`. Registration and password reset are still one atomic `READ COMMITTED` transaction each, with no network calls. Writing the auth tables ourselves would replace the parts of Better Auth we chose it for.
- **Impact**: No PRD, TDR or existing code changes. `Engineering/database.md` T10 already assumes this.
- **Migration**: None.
