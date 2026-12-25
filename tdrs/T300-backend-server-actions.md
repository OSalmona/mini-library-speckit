# T300 — Backend Architecture: Full-stack Next.js with Server Actions

| Field | Value |
|-------|-------|
| Status | Accepted |
| Date | 2026-12-23 |
| Deciders | Project owner |
| Supersedes | — |
| Related | T100, T310, T400, T800, T500, T600, T700, all PRDs |

## Context
The app needs server-side logic for registration and login (P002), borrowing (P005), returns and fines (P006), and catalogue management with CSV import (P007). We want this logic in the same Next.js codebase (T100), without a separate API layer to design, version and secure.

## Decision
Next.js is used as a **full-stack framework**.
- **All mutations** (create, update, delete) are implemented as **Server Actions** (`"use server"`).
- **We do not build API routes or Route Handlers** (`app/**/route.ts`) for application operations.
- **Reads** happen directly on the server in **Server Components**, which call a data-access layer that uses Prisma (T400).

## Rules
| ID | Rule |
|----|------|
| T300-R1 | Every state change goes through a Server Action. Examples: register, verify email, log in and log out, reset password, borrow, record a return, mark a fine paid, manage books and copies, import a CSV. |
| T300-R2 | No `route.ts` Route Handlers and no `pages/api` for these operations. Any exception needs its own TDR (see T300-R12, T500-Q1). |
| T300-R3 | Server Actions live in `src/actions/<domain>.ts`, for example `actions/loans.ts` and `actions/auth.ts`. Each file starts with `"use server"`. |
| T300-R4 | **Every action checks authentication and authorisation itself.** It never relies on the page having hidden a button. Librarian-only actions check the role (P007-FR07). |
| T300-R5 | **Every action validates its input on the server** with a schema (Zod), whatever the client did. |
| T300-R6 | Actions stay thin. They validate, check permissions, call a **service function** in `src/server/services/` that holds the business rules (BR-xx), then revalidate. The business rules are never written inside a component or an action. |
| T300-R7 | Actions return a typed result such as `{ ok: true, data }` or `{ ok: false, error }`, with error messages ready to translate (P001-FR01). Expected business failures, like reaching the borrow limit, are returned, not thrown. |
| T300-R8 | After a successful mutation, the action calls `revalidatePath` or `revalidateTag` so availability counts are never stale (P003 non-functional requirement). |
| T300-R9 | Forms use `<form action={…}>` with `useActionState` so they work before JavaScript loads, and show pending and error states. |
| T300-R10 | *Superseded by T310-R9: pages call service read functions; there is no `src/server/queries/`.* ~~Reads stay in Server Components through `src/server/queries/`. Server Actions are not used for page data loading.~~ |
| T300-R11 | Server-only modules (Prisma, services, queries) import `server-only` so they can never be bundled into client code. |
| T300-R12 | **Email links** (verify email, reset password, change email) open a **page**. The page shows a **Confirm** or **Set new password** button that submits a Server Action carrying the token. Nothing changes just because a link was opened. No Route Handler is used. |
| T300-R13 | **Background jobs** (daily reminders P006-FR10–FR13) are **Node scripts** in `scripts/`, for example `scripts/send-reminders.ts`, run by cron (T700). They call the same `src/server/services/` functions. They are not HTTP endpoints and not Server Actions. Because services import `server-only` (T300-R11), scripts run with the `react-server` export condition (for example `tsx --conditions=react-server scripts/send-reminders.ts`). |

## Layering
> **Superseded by T310.** The current layering adds a repository layer and removes `src/server/queries/`. See [T310](T310-three-tier-architecture.md) and [`Engineering/architecture.md`](../Engineering/architecture.md).

```
UI (Server Components / Client Components)
      │ read                         │ mutate
      ▼                              ▼
src/server/queries/*        src/actions/*  ("use server": auth + validation + revalidate)
      │                              │
      └──────────► src/server/services/*  (business rules BR-01…BR-10, transactions)
                              │
                              ▼
                     Prisma Client (T400) ──► PostgreSQL (T200)
```

## Alternatives considered
| Option | Why not chosen |
|--------|----------------|
| REST API with Route Handlers (`route.ts`) | A second interface to design, secure and keep in sync. The project owner explicitly chose not to use it. |
| tRPC or GraphQL | Adds a layer and its tooling. Server Actions already give type-safe calls from the UI. |
| Separate backend service | Two deployments and duplicated types. Too much for a small library system. |

## Consequences
**Positive**
- One codebase, end-to-end TypeScript types, and no hand-written API contract.
- Forms work with progressive enhancement.
- Business rules sit in one service layer, which is easy to unit-test.

**Negative / trade-offs**
- There is no public API. A future mobile app or integration would need a new TDR.
- Server Actions are public POST endpoints under the hood. Forgetting an auth check in one action is a security hole, so T300-R4 is mandatory and must be covered by tests.
- Some features need an HTTP endpoint or a process outside a user request (see open points).

## Open points
All resolved (2026-12-23):

| ID | Point | Resolution |
|----|-------|-----------|
| T300-Q1 | Email links on GET | Page + Confirm button → T300-R12 |
| T300-Q2 | Scheduled reminders | Cron + Node script → T300-R13, **T700** |
| T300-Q3 | Authentication library | Better Auth → **T500** |
| T300-Q4 | Email provider | SMTP via Nodemailer → **T600** |

## Change history
| Date | Change |
|------|--------|
| 2026-12-23 | Created and accepted. |
| 2026-12-23 | Open points resolved: email-link pattern (R12), background jobs (R13); auth in T500, email in T600. |
| 2026-12-23 | R10 and the layering diagram superseded by T310 (repository layer). Zod choice in R5 recorded in T800. |
