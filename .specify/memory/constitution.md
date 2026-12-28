# Mini Library Constitution

## Core Principles

### I. Requirements Are Traceable

- Every scope, behaviour or business-rule decision MUST trace to a PRD in `prds/`. Every technical
  decision MUST trace to an accepted TDR in `tdrs/`.
- Specs, plans and tasks MUST cite the IDs they implement (`P00N-FRnn`, `BR-nn`, `Tnnn-Rn`).
- Each business rule is defined only in its owner PRD. Other documents MUST reference it by ID and
  MUST NOT redefine it.
- Work listed as out of scope in a PRD MUST NOT be built until that PRD is formally updated.
- A gap or contradiction in the sources MUST be raised with the project owner, not settled silently
  in code.

**Rationale**: One owner per decision keeps product intent, design and code from drifting apart.

### II. Layers Depend Downward Only

- Mutations MUST follow App Router → Server Action → Service → Repository. Reads MUST go from a
  Server Component to a service read function to a repository.
- Business rules MUST live in services. Pages, components, actions and repositories MUST NOT
  contain them.
- Only repositories may query through Prisma Client. The sole exceptions are those in T310-R2:
  `src/server/db.ts`, the seed script and Better Auth's adapter.
- Services and repositories MUST import `server-only`, and MUST NOT use Next.js request or cache
  APIs or receive `FormData`.
- Every state change MUST be a Server Action, except background jobs, which are scripts that call
  services. Route Handlers for application operations are prohibited without a new TDR.
- ESLint import restrictions MUST enforce these boundaries.

**Rationale**: Actions, pages and cron scripts share the same rules, and all database access can be
audited in one place. (T300, T310)

### III. Data Integrity Is Guaranteed by the Database (NON-NEGOTIABLE)

- Every critical invariant MUST be backed by a database constraint as well as application logic.
- Multi-step business operations MUST be atomic: one transaction, opened by a service through
  `runInTransaction`, with `tx` passed to every repository call inside it. The one exception is a
  transaction that Better Auth's adapter opens for its own tables (T500). It MUST still be a single
  atomic transaction.
- Transactions MUST use `READ COMMITTED` with explicit row locks, taken in the order
  `user` → `book` → `copy` → `loan`. `SERIALIZABLE` MUST NOT be used.
- Network I/O MUST NOT happen inside a transaction.
- Availability and overdue status MUST be derived, never stored.
- Books and copies MUST be retired, never physically deleted. Loan and fine history MUST be kept.
- Money MUST be stored as whole EGP integers. Moments MUST be stored as `timestamptz` in UTC, and
  calendar-day calculations MUST use Africa/Cairo time.

**Rationale**: A copy lent twice, a fourth active loan or a wrong fine breaks the product's core
promise, even when it happens only under concurrent requests. (T200, T210, T400)

### IV. Every Boundary Is Untrusted (NON-NEGOTIABLE)

- Every Server Action MUST check authorisation itself; public actions such as registration and
  login MUST be explicitly identified as public. Hiding a control in the UI is not authorisation.
- Every action MUST parse its input with a Zod schema before calling a service, whatever the client
  already checked. Pages MUST validate `params` and `searchParams`.
- Environment variables and every CSV row MUST be validated with Zod.
- Services MUST check permission on the specific record. A valid ID is not a permitted ID.
- Borrow eligibility MUST be checked again on the server at borrow time.
- Raw SQL MUST be parameterised and MUST live only in repositories or migrations.
- National IDs, phone numbers, passwords and tokens MUST NOT be logged. National IDs and phone
  numbers MUST be visible only to the member concerned and to librarians.
- Secrets MUST NOT be committed, built into images or imported into client code.

**Rationale**: Server Actions are public POST endpoints, and the system holds national identity
data. One missed check is a security hole. (P002, T300, T500, T700, T800)

### V. Arabic and English Are Equal

- Every screen and email MUST be available in Arabic and English. Arabic is the default locale.
- User-facing text MUST come from the message catalogues. Actions, services and schemas MUST return
  message keys, never sentences. A missing key MUST fail the build or a test.
- Layout MUST use logical CSS utilities so that right-to-left works. Physical left/right utilities
  are prohibited.
- Dates, numbers and money MUST use next-intl formatters. The Arabic UI shows Arabic-Indic digits,
  except for ISBNs and copy IDs, which stay in Western digits.
- Number inputs MUST accept both digit sets and MUST be stored as 0-9.
- UI work is not done until it has been checked in both locales and at 360 px width.

**Rationale**: Arabic is the first experience for every visitor, so it cannot be a later
translation pass. (P001, T110)

### VI. Business Rules Are Proven by Tests

- Every business rule (`BR-nn`) MUST have service tests that run against a real PostgreSQL test
  database. Mocking Prisma Client for business rules is prohibited.
- Concurrency tests MUST cover two members competing for the last copy, one member sending
  simultaneous borrows, and a borrow racing a retire of the same copy.
- Every Server Action MUST be tested for authorisation, invalid input and result shape.
- Zod schemas MUST be tested with valid and invalid input. Raw SQL queries MUST have their own test.
- Key user flows MUST have end-to-end tests in both Arabic and English.
- A feature is complete only when its PRD acceptance criteria are verified.

**Rationale**: Locks, constraints and date arithmetic cannot be proven against mocks.
(T210-R10, T310-R13, T400-R11)

### VII. Simplicity Within the Decided Stack

- Build only what a current PRD requires. Speculative features and abstractions are prohibited.
- Use plain module functions. Generic repositories and dependency-injection containers are
  prohibited.
- Components MUST be Server Components unless they need interactivity.
- A new datastore, service, framework or replacement for a decided technology MUST have an accepted
  TDR first.
- Any added complexity MUST be justified in the plan, with the simpler option that was rejected.

**Rationale**: This is a system for one library branch, run on one server. Each extra part is a
lasting maintenance cost. (P001, T310, T700)

## Technology & Operational Constraints

The accepted TDRs are fixed technical context. They hold the full rules; this table is a summary.

| Area | Constraint | Source |
|------|------------|--------|
| Framework | Next.js 16, App Router only; TypeScript strict; pnpm | T100 |
| UI and i18n | Tailwind CSS, shadcn/ui, next-intl | T110 |
| Database | PostgreSQL is the only datastore for application data | T200, T210 |
| Data access | Prisma; schema changes only through committed migrations | T400 |
| Authentication | Better Auth through Server Actions, with no HTTP handler mounted | T500, T510 |
| Email | Nodemailer over SMTP; Mailpit in development and test | T600 |
| Deployment | Docker Compose on our own server; GitHub Actions for CI/CD | T700 |
| Validation | Zod is the only validation library | T800 |

- **Performance**: catalogue search MUST return in under 1 second for up to 50,000 books, and
  availability MUST NOT be stale after a borrow or return.
- **Recovery**: the database MUST be backed up daily, kept for 7 days and copied off the server.
  A restore MUST be tested before go-live.
- **Releases**: migrations MUST succeed before the new app version starts. A failed migration MUST
  stop the release.
- **Go-live blockers**: production MUST NOT launch until T600-Q1 (SMTP provider and domain),
  T700-Q1 (server) and T700-Q2 (off-site backup storage) are settled.
- **Authentication route**: if a Better Auth flow proves to need its HTTP route, work on that flow
  MUST stop until the project owner decides (T500-Q1).

## Development Workflow & Quality Gates

1. **Specify**: each feature starts from a PRD, and its spec inherits that PRD's requirements and
   acceptance criteria.
2. **Plan**: the plan MUST include a Constitution Check against Principles I–VII and MUST NOT
   contradict an accepted TDR. If it needs to, the superseding TDR is written and accepted first.
3. **Implement**: read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js
   code, as `AGENTS.md` requires.
4. **Verify**: every pull request MUST pass lint, typecheck and tests against PostgreSQL in CI
   before it is merged.
5. **Review**: reviewers MUST check layer boundaries, authorisation, transaction and lock use,
   message keys and right-to-left layout.

An accepted TDR is not edited to change its decision; a new TDR supersedes it. PRD and TDR numbers
are never reused.

## Governance

**Authority**: This constitution takes precedence over other development practices. Under it, PRDs
decide what is built, TDRs decide how, and `Engineering/` explains the design. A PRD wins over specs,
plans and code; an accepted TDR wins over `Engineering/` and code. If this constitution conflicts
with a PRD or an accepted TDR, the affected work MUST stop until the project owner amends one of
them.

**Amendments**: A change MUST be proposed in a pull request that states the reason, the impact on
existing PRDs, TDRs and code, and a migration plan where existing work no longer complies. The
project owner MUST approve it.

**Versioning**: This document uses semantic versioning.
- MAJOR: a principle or governance rule is removed or redefined incompatibly.
- MINOR: a principle or section is added, or guidance is materially expanded.
- PATCH: wording is clarified without changing meaning.

**Compliance**: Every plan and pull request MUST be checked against this constitution. An exception
MUST be recorded in the plan with its reason and the rejected simpler alternative, and MUST be
approved by the project owner. Exceptions to a NON-NEGOTIABLE principle require an amendment.
`AGENTS.md` provides runtime guidance for coding agents.

**Version**: 1.1.0 | **Ratified**: 2026-12-25 | **Last Amended**: 2026-12-28
