# T800 — Validation: Zod

| Field | Value |
|-------|-------|
| Status | Accepted |
| Date | 2026-12-23 |
| Deciders | Project owner |
| Supersedes | — |
| Related | T300 (R5, R7), T310, T110 (R5), T500, T700, P002, P005, P007 |

## Context
Server Actions are public POST endpoints (T300). Their input can't be trusted, whatever the browser did. Pages also receive untrusted `params` and `searchParams`, the CSV import (P007) brings in rows from a file, and the app depends on environment variables (T700-R4).
T300-R5 mentions Zod in passing, but nothing yet records the library choice, where schemas live, or how errors become translated messages.

## Decision
**Zod** is the only validation library. Use the latest stable major at project start (Zod 4).
Validation happens **at the boundary**, where data comes into the server: in Server Actions, in pages (route params), in the CSV importer and in environment loading. Everything below the boundary (services, repositories) works with already validated, typed data.

## Rules
| ID | Rule |
|----|------|
| T800-R1 | Schemas live in `src/lib/schemas/<domain>.ts` (for example `schemas/loans.ts`, `schemas/books.ts`). These files are **isomorphic**: no `server-only`, no Prisma, no Node APIs. Client forms can import them for instant feedback. |
| T800-R2 | **Every Server Action parses its input with `schema.safeParse()` before doing anything else** apart from the session check (T310-R8). If parsing fails, the action returns `{ ok: false, error: "validation", fieldErrors }` and never calls a service. |
| T800-R3 | Types for service input come from the schema with `z.infer<typeof schema>`. They are never written by hand, so a schema and its type can't drift apart. |
| T800-R4 | Pages validate `params` and `searchParams` with Zod before passing them to a service (for example the page number, sort order and filters on the catalogue page, P003). Invalid values fall back to defaults or `notFound()`. |
| T800-R5 | **Error messages are message keys, never English text** (T110-R5). Each schema sets `error` to a key such as `"validation.email.invalid"` or `"validation.required"`. The action converts the `ZodError` into `fieldErrors: Record<field, messageKey[]>` with one shared helper, `toFieldErrors()` in `src/lib/schemas/errors.ts`. |
| T800-R6 | Client forms may use the same schema to show errors before submitting (T300-R9). That is a convenience only: **server-side parsing (R2) is still mandatory**. |
| T800-R7 | Schemas also normalise data: trim strings, lower-case emails, turn empty strings into `undefined`, and coerce numbers and dates from `FormData` (`z.coerce`). The service receives clean values. |
| T800-R8 | Zod checks the **shape and format** of input (required, length, format, ranges). **Business rules** that need the database (borrow limit BR-xx, unique ISBN, copy available) stay in services (T310-R6) and return business errors there. Uniqueness is also enforced by database constraints (T200). |
| T800-R9 | **CSV import** (P007) parses each row with a row schema and collects every failing row with its line number and field errors, instead of stopping at the first failure. |
| T800-R10 | **Environment variables** are parsed once at startup by a Zod schema in `src/server/env.ts`. The app fails fast if a variable is missing or malformed. The rest of the code imports `env` from there, never `process.env` directly. `.env.example` lists the same variables (T700-R4). |
| T800-R11 | Identifiers from the client (book ID, copy ID, loan ID) are validated for format in the schema. Ownership and permission are still checked in the service (T310-R6). A valid ID is not a permitted ID. |

## Alternatives considered
| Option | Why not chosen |
|--------|----------------|
| Valibot | Smaller bundle, but a smaller community and fewer integrations. Zod is the de facto standard in the Next.js ecosystem and the project owner chose it. |
| Yup / Joi | Weaker TypeScript type inference; Joi doesn't run well in the browser. |
| Hand-written checks | Easy to get inconsistent, and the TypeScript types aren't derived from the checks. |
| Validating inside services instead of at the boundary | Services would repeat parsing for every caller. A boundary check plus typed service input is simpler and clearer. |

## Consequences
**Positive**
- One schema gives the server check, the client check and the TypeScript type.
- Translated, field-level errors work the same way in every form.
- Bad config is caught at startup, not in the middle of a request.

**Negative / trade-offs**
- Schemas in `src/lib/schemas/` are shipped to the browser when a client form imports them. They must never contain secrets or server-only logic (R1).
- Two kinds of error exist: validation errors (from Zod) and business errors (from services). The UI has to handle both. The shared result type (T300-R7) keeps this manageable.

## Open points
None.

## Change history
| Date | Change |
|------|--------|
| 2026-12-23 | Created and accepted. Records the Zod choice mentioned in T300-R5. |
