# Mini Library — Architecture

This document explains how the Mini Library code is organised and how a request moves through it.
The binding rules are in the TDRs: [T300](../tdrs/T300-backend-server-actions.md) (Server Actions), [T310](../tdrs/T310-three-tier-architecture.md) (layering), [T400](../tdrs/T400-orm-prisma.md) (Prisma) and [T800](../tdrs/T800-validation-zod.md) (Zod validation). If this document and a TDR disagree, the TDR wins.

## 1. Overview: a three-tier architecture

The app is one Next.js 16 codebase ([T100](../tdrs/T100-framework-nextjs.md)) split into three tiers:

| Tier | What it does | Where it lives |
|------|--------------|----------------|
| **Presentation** | Shows pages, takes user input | App Router pages and components, plus the Server Actions that receive form submissions |
| **Business logic** | Decides what is allowed and what happens | Service layer |
| **Data** | Stores and loads data | Repository layer (Prisma) → PostgreSQL |

The presentation tier contains two layers, so in code there are **four layers**. Each layer talks only to the one directly below it:

```
┌──────────────────────────────────────────────────────────────────┐
│ 1. APP ROUTER — src/app/[locale]/**                              │
│    page.tsx / layout.tsx (Server Components), client components  │
│    Routing and rendering only                                    │
└───────────────┬──────────────────────────────────┬───────────────┘
                │ mutate (form submit)             │ read (render)
                ▼                                  │
┌───────────────────────────────────┐              │
│ 2. SERVER ACTIONS — src/actions/* │              │
│    "use server"                   │              │
│    auth → Zod parse → service     │              │
│    → revalidate → typed result    │              │
└───────────────┬───────────────────┘              │
                ▼                                  ▼
┌──────────────────────────────────────────────────────────────────┐
│ 3. SERVICES (business logic) — src/server/services/*             │
│    Business rules BR-xx, permissions on records, transactions    │
└───────────────────────────────┬──────────────────────────────────┘
                                ▼
┌──────────────────────────────────────────────────────────────────┐
│ 4. REPOSITORIES (data access) — src/server/repositories/*        │
│    The only code that uses Prisma Client                         │
└───────────────────────────────┬──────────────────────────────────┘
                                ▼
                   Prisma Client (src/server/db.ts)
                                ▼
                           PostgreSQL

  Zod schemas — src/lib/schemas/*  (used by layer 2, by page params in layer 1,
                                    and optionally by client forms)
```

### Why reads don't go through Server Actions
**Mutations** follow the full path: page → Server Action → service → repository.
**Reads** skip the action layer: a Server Component page calls a service read function directly.

Next.js builds Server Actions for **mutations**. Each call is a POST request, the browser sends them one at a time, and they aren't meant for loading page data. Rendering a page through Server Actions would be slower and gain nothing. Pages already run on the server, so they can call the service layer safely. Reads still get the same business rules, because they go through services.

## 2. The layers

### Layer 1 — App Router (presentation)
- **Location:** `src/app/[locale]/**/page.tsx`, `layout.tsx`, `src/components/**`
- **Does:** routing, rendering, layout, forms (`<form action={serverAction}>` with `useActionState`, T300-R9), translation (T110).
- **May call:** service **read** functions (Server Components only) and Server Actions.
- **Must not:** contain business rules, import Prisma or repositories, or trust `params` and `searchParams` without Zod parsing (T800-R4).

Components are Server Components by default. `"use client"` is only for interactive parts (T100-R3).

### Layer 2 — Server Actions
- **Location:** `src/actions/<domain>.ts`, each file starting with `"use server"`.
- **Does:** the entry point for every state change. Each action always does the same five steps (T310-R8):
  1. **Authenticate and check the role** with `requireMember()` or `requireLibrarian()` (T500-R8).
  2. **Validate input** with the Zod schema (`safeParse`). If it fails, return field errors as message keys (T800-R2, R5).
  3. **Call one service function** with the typed input and the actor.
  4. **Revalidate** (`revalidatePath` / `revalidateTag`) on success (T300-R8).
  5. **Return a typed result**: `{ ok: true, data }` or `{ ok: false, error, fieldErrors? }` (T300-R7).
- **Must not:** contain business rules or call repositories or Prisma.

### Layer 3 — Services (business logic)
- **Location:** `src/server/services/<domain>.ts` (`import "server-only"`).
- **Does:** applies the business rules from the PRDs (borrow limit, fines, availability), checks permissions on specific records ("is this the member's own loan?"), and decides **transaction boundaries**.
- **Input:** validated, typed data (`z.infer<…>`) plus the actor. A service doesn't parse raw `FormData`.
- **Output:** domain data, or a typed business error with a message key. Unexpected failures throw.
- **Callers:** Server Actions (mutations), pages (reads), cron scripts in `scripts/` (T300-R13).
- **Must not:** import Prisma Client or `db`. It goes through repositories.

### Layer 4 — Repositories (data access)
- **Location:** `src/server/repositories/<domain>.ts` (`import "server-only"`).
- **Does:** runs Prisma queries, including raw SQL for row locking or trigram search (T400-R5). Returns rows or shaped data.
- **Every function accepts an optional transaction client** `tx` (defaults to `db`), so services can group calls into one transaction (T310-R4).
- **Must not:** make business decisions. "Is the member over their limit?" belongs in the service. "Count this member's active loans" belongs in the repository.

### Cross-cutting: validation with Zod
- **Schemas:** `src/lib/schemas/<domain>.ts`. They are isomorphic (no server-only code), so client forms can reuse them for instant feedback (T800-R1, R6).
- **Server validation is always mandatory** in the action, whatever the client did (T800-R2).
- **Zod checks shape and format; services check business rules** (T800-R8). For example, Zod checks that an ISBN is well-formed, and the service checks that it isn't already in the catalogue.
- **Errors are message keys**, converted with `toFieldErrors()` so the UI can translate them into EN or AR (T800-R5, T110-R5).
- **Environment variables** are validated once in `src/server/env.ts` (T800-R10).
- **CSV import rows** are validated one by one, and all failures are reported together (T800-R9).

## 3. Folder structure

```
src/
├── app/
│   └── [locale]/                     # Layer 1 — pages, layouts (T100-R7)
│       ├── books/[bookId]/page.tsx
│       └── …
├── components/                       # Layer 1 — UI (shadcn/ui under components/ui, T110)
├── actions/                          # Layer 2 — "use server"
│   ├── auth.ts
│   ├── books.ts
│   └── loans.ts
├── lib/
│   └── schemas/                      # Zod schemas (isomorphic, T800)
│       ├── errors.ts                 #   toFieldErrors()
│       ├── books.ts
│       └── loans.ts
├── proxy.ts                          # Chooses the language, renews the session (T520); decides no access
└── server/                           # server-only code
    ├── services/                     # Layer 3 — business logic
    │   ├── books.ts
    │   └── loans.ts
    ├── repositories/                 # Layer 4 — Prisma only
    │   ├── transaction.ts            #   runInTransaction() with serialization retry
    │   ├── books.ts
    │   ├── copies.ts
    │   └── loans.ts
    ├── db.ts                         # Prisma Client singleton (T400-R3)
    ├── auth.ts                       # Better Auth instance (T500-R1); only services/auth.ts uses it
    ├── session.ts                    # getCurrentUser(), requireMember(), requireLibrarian()
    ├── security-log.ts               # The only events and fields that may be logged
    ├── email/                        # Nodemailer + templates (T600)
    └── env.ts                        # Zod-validated environment (T800-R10)
prisma/
├── schema.prisma
├── migrations/
└── seed.ts
scripts/                              # cron jobs → call services (T300-R13)
```

## 4. The dependency rule

> **Dependencies point down only.** A layer may depend on the layer directly below it, and never on a layer above it.

```
App Router  ──►  Server Actions  ──►  Services  ──►  Repositories  ──►  Prisma / PostgreSQL
     └──────────── reads ────────────────►┘
```

This means:

1. **Lower layers know nothing about upper layers.** A repository doesn't know which service calls it. A service doesn't know whether a Server Action, a page or a cron script called it. So a service never imports `next/navigation`, `next/cache` (`revalidatePath`), `FormData`, cookies or headers. Those belong to layers 1 and 2.
2. **No skipping layers.** A page or action never calls a repository or Prisma directly. It always goes through a service. The one shortcut the rule allows is a page calling a service read function instead of a Server Action (§1).
3. **No upward or circular imports.** If a lower layer needs something from a higher one, the design is wrong. Pass the value in as an argument instead. For example, the action passes the actor into the service, and the service passes `tx` into the repository.
4. **Data moves down as plain, typed values and comes back up as results.** Raw `FormData` stops at the action (Zod turns it into typed input). Prisma's query API stops at the repository: services receive plain rows or objects. Business results go back up as `{ ok, data | error }`.
5. **Side layers can be used from any layer that needs them, but they import nothing from the main layers.** `src/lib/schemas` (Zod) and shared types are imported by the layers above, and never import actions, services or repositories themselves.

The table below spells out exactly what each folder may import.

### Import rules

| From ↓ may import → | `actions` | `services` | `repositories` | `db` / Prisma | `lib/schemas` |
|---------------------|:---------:|:----------:|:--------------:|:-------------:|:-------------:|
| `app`, `components` | ✓ | ✓ (reads, Server Components only) | ✗ | ✗ | ✓ |
| `actions` | — | ✓ | ✗ | ✗ | ✓ |
| `services` | ✗ | ✓ (other domains' reads only) | ✓ | ✗ (types only) | ✓ (types) |
| `repositories` | ✗ | ✗ | ✓ | ✓ | ✗ |
| `scripts` | ✗ | ✓ | ✗ | ✗ | ✓ |
| `src/proxy.ts`, `src/server/session.ts` | ✗ | ✓ (the session functions of `auth`) | ✗ | ✗ | ✓ |

ESLint `no-restricted-imports` rules enforce this table (T310-R12).
Better Auth's Prisma adapter in `src/server/auth.ts` is the one allowed exception for `db` (T310-R2).

## 5. A request end to end

### Mutation: a member borrows a book (P005)
The member picks a **book** and the system picks the **copy** (P005-FR06). The full transaction is described in [`database.md` §5.3 T1](database.md#t1--borrow-a-book-p005-fr02fr09-br-01-br-04-br-05-br-09).

```ts
// src/lib/schemas/loans.ts — shape and format only
export const borrowSchema = z.object({
  bookId: z.uuid({ error: "validation.bookId.invalid" }),
});
export type BorrowInput = z.infer<typeof borrowSchema>;
```

```ts
// src/actions/loans.ts — Layer 2
"use server";
export async function borrowBookAction(_prev: ActionResult, formData: FormData) {
  const member = await requireMember();                        // 1. auth
  const parsed = borrowSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success)                                          // 2. validate
    return { ok: false, error: "validation", fieldErrors: toFieldErrors(parsed.error) };

  const result = await loanService.borrowBook(member, parsed.data); // 3. service
  if (result.ok) revalidatePath("/[locale]/books", "layout");       // 4. revalidate
  return result;                                                    // 5. result
}
```

```ts
// src/server/services/loans.ts — Layer 3
export async function borrowBook(actor: Member, input: BorrowInput) {
  const today = todayInCairo();                                           // T200-R5
  return runInTransaction(async (tx) => {
    const member = await userRepo.lockMemberForUpdate(actor.id, tx);      // serialise this member's borrows
    if (!member.emailVerified) return fail("loans.emailNotVerified");     // BR-05
    if (await loanRepo.hasOverdueLoan(actor.id, today, tx)) return fail("loans.overdue");   // BR-09
    if (await fineRepo.hasUnpaidFine(actor.id, tx)) return fail("loans.unpaidFine");        // BR-09
    if ((await loanRepo.countActiveLoans(actor.id, tx)) >= MAX_ACTIVE_LOANS)
      return fail("loans.limitReached");                                  // BR-01
    const copy = await copyRepo.pickAvailableCopyForUpdate(input.bookId, tx); // SKIP LOCKED
    if (!copy) return fail("loans.copyUnavailable");                      // BR-04
    const loan = await loanRepo.createLoan(
      { memberId: actor.id, copyId: copy.id, dueDate: addDays(today, LOAN_PERIOD_DAYS) }, tx);
    return ok(loan);                       // availability is derived, so no copy row to update
  });
}
```

```ts
// src/server/repositories/loans.ts — Layer 4
export function countActiveLoans(memberId: string, tx: Prisma.TransactionClient = db) {
  return tx.loan.count({ where: { memberId, returnedAt: null } });
}
```

### Read: the book details page (P004)

```ts
// src/app/[locale]/books/[bookId]/page.tsx — Layer 1
export default async function BookPage({ params }: PageProps<"/[locale]/books/[bookId]">) {
  const parsed = bookParamsSchema.safeParse(await params);  // T800-R4
  if (!parsed.success) notFound();
  const book = await bookService.getBookDetails(parsed.data.bookId); // Layer 3
  if (!book) notFound();
  return <BookDetails book={book} />;
}
```

The examples show the shape of the code; names and fields will follow the Prisma schema once it exists.

## 6. Transactions

The full catalogue of transactions, with locking per operation, is in [`database.md` §5](database.md#5-transactions).


- **Services decide** where a transaction starts and ends. Repositories never open one themselves.
- Use `runInTransaction(fn)` from `src/server/repositories/transaction.ts`. It wraps `db.$transaction` and retries on serialization failures (T400-R6).
- Pass the `tx` you received into **every** repository call inside the transaction. A call without `tx` silently runs outside the transaction.

## 7. Errors and results

| Kind | Raised by | Example | How it reaches the user |
|------|-----------|---------|-------------------------|
| Validation error | Zod in the action or page | Missing field, bad email | `{ ok: false, error: "validation", fieldErrors }`, shown next to the field |
| Business error | Service | Borrow limit reached | `{ ok: false, error: "loans.limitReached" }`, shown as a form message |
| Not authenticated / not allowed | `requireMember()` / `requireLibrarian()` | Member calls a librarian action | Redirect to login, or `notFound()` for a wrong role |
| Unexpected failure | Anywhere (thrown) | Database down | Route `error.tsx` boundary, logged without personal data (T700-R7) |

All `error` values are message keys translated by next-intl (T110-R5).

## 8. Testing by layer

| Layer | What to test | How |
|-------|--------------|-----|
| Zod schemas | Accepts valid input, rejects invalid input with the right keys | Pure unit tests |
| Services | Every business rule BR-xx | Against the real Postgres test database (T400-R11) |
| Repositories | Covered through service tests; raw SQL gets its own test | Test database |
| Server Actions | Rejects unauthenticated or wrong-role callers; returns field errors on bad input | Unit tests with a mocked session |
| Pages | Key flows in EN and AR | End-to-end tests |
