# Mini Library — Technical Decision Records (TDRs)

This folder records every **technical decision** for the Mini Library system: what was chosen, why, what else was considered, and what follows from it.
Product requirements live in [`../prds/`](../prds/README.md). TDRs decide **how** those requirements are built.

If code disagrees with an accepted TDR, the TDR wins until it is superseded by a new one.

## TDR register

| ID | TDR | Decision | Status |
|----|-----|----------|--------|
| T100 | [Framework — Next.js 16](T100-framework-nextjs.md) | Build the app on Next.js 16 (App Router), scaffolded with `create-next-app` | Accepted |
| T110 | [UI & i18n — Tailwind, shadcn/ui, next-intl](T110-ui-and-i18n.md) | Tailwind + shadcn/ui; next-intl for EN/AR with RTL through logical utilities | Accepted |
| T200 | [Database — PostgreSQL](T200-database-postgresql.md) | PostgreSQL is the only database | Accepted |
| T300 | [Backend — Full-stack Next.js with Server Actions](T300-backend-server-actions.md) | All mutations are Server Actions; no API routes or Route Handlers for app operations | Accepted |
| T400 | [ORM — Prisma](T400-orm-prisma.md) | Prisma for schema, migrations and data access | Accepted |
| T500 | [Authentication — Better Auth](T500-authentication-better-auth.md) | Better Auth + Prisma adapter, called only from Server Actions | Accepted |
| T600 | [Email — SMTP via Nodemailer](T600-email-smtp-nodemailer.md) | Provider-neutral SMTP; Mailpit locally | Accepted |
| T700 | [Deployment — Docker Compose on own server](T700-deployment-docker.md) | VPS with app, db, cron, backup and Caddy containers | Accepted |

## Still open
Everything else is decided. These are deliberately **deferred** and must be settled **before go-live**:

| ID | Point | Why it blocks go-live |
|----|-------|-----------------------|
| T600-Q1 | Production SMTP provider and sending domain | Verification, reset and reminder emails can't reach real users without it |
| T700-Q1 | VPS provider (planned 2 vCPU / 4 GB) | Nowhere to deploy without it |
| T700-Q2 | Off-site backup storage | T200-R11 requires backups kept off the server |

**Decision on hold:** T500-Q1. If scaffolding shows a Better Auth flow needs its HTTP route, work stops and the project owner decides.

## Conventions

### Numbering
- TDRs are numbered in **steps of 100**: `T100`, `T200`, `T300`, …
- The next new top-level decision takes the next free hundred (currently `T800`).
- A follow-up decision that refines an existing one can take a number inside its block. For example, `T210` could cover Postgres hosting under T200, and `T410` could cover the migration workflow under T400. This keeps related decisions together.
- Numbers are **never reused**, even when a TDR is superseded or rejected.
- File name: `T<number>-short-kebab-name.md`. Copy [`_TEMPLATE.md`](_TEMPLATE.md).

### Status lifecycle
`Proposed` → `Accepted` → (`Superseded by T<nnn>` | `Deprecated`)
A rejected proposal is kept with status `Rejected`, so the reasoning isn't lost.

An accepted TDR is **not edited to change the decision**. Write a new TDR that supersedes it, then set the old one's status to `Superseded by T<nnn>`. Clarifications and new consequences may be added to the change history.

### Linking to PRDs
Each TDR lists the PRD requirements it supports or affects (for example `P005-FR09`). When a TDR makes a PRD requirement harder or impossible, it says so under **Consequences**.

### Using TDRs with Spec Kit
`/speckit-plan` should read the accepted TDRs as fixed technical context. A plan must not contradict an accepted TDR. If it needs to, a new TDR is written first.
