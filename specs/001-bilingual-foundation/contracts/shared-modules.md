# Contract: Shared Modules

Signatures that later phases rely on. Every module under `src/server/` imports `server-only`. Message keys are strings such as `"validation.required"`, never sentences.

## `src/lib/digits.ts` (any code)

```ts
export function toWesternDigits(value: string): string;
```

Converts `٠-٩` to `0-9` and changes nothing else.

| Input | Output |
|-------|--------|
| `٠1٢3` | `0123` |
| `٠١٠-١٢٣` | `010-123` |
| `كتاب ٥` | `كتاب 5` |
| empty string | empty string |

## `src/lib/action-result.ts` (any code)

```ts
export type FieldErrors = Record<string, string[]>;
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: FieldErrors };
```

## `src/lib/schemas/errors.ts` (any code)

```ts
export function toFieldErrors(error: z.ZodError): FieldErrors;
```

- Nested fields use dotted names, for example `address.city`.
- Errors that belong to no field go under `_form`.
- Several errors on one field keep their order.

## `src/server/repositories/transaction.ts` (services only)

```ts
export function runInTransaction<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T>;
export class TransactionConflictError extends Error {}
```

| Situation | Behaviour |
|-----------|-----------|
| `fn` succeeds | Commits and returns its value |
| `fn` throws another error | Rolls back and rethrows it, without a retry |
| Deadlock, serialization failure or `loan_one_active_per_copy` violation | Rolls back and runs `fn` again, up to 3 retries |
| Still colliding after the last retry | Rolls back and throws `TransactionConflictError` with the cause |

- Isolation is always `READ COMMITTED` (T210-R1).
- `fn` can run more than once, so it must not send email or call other services over the network (T210-R9).
- `fn` must throw, not return, to undo its changes.

## `src/server/email/send.ts` (services only)

```ts
export type EmailMessage = { to: string; subject: string; html: string; text: string };
export type SendEmailResult = { ok: true } | { ok: false };
export function sendEmail(message: EmailMessage): Promise<SendEmailResult>;
```

- Never throws for a delivery failure (T600-R5). It logs the error code without the recipient, content or credentials.
- The only module that imports Nodemailer (T600-R1).
- Has a short timeout, so an unreachable server can't hold up the caller for long.

## Number and date formats: `src/i18n/formats.ts`

| Name | Kind | Arabic | English |
|------|------|--------|---------|
| `integer` | number | `١٬٢٣٤` | `1,234` |
| `dateLong` | date | `٢٧ ديسمبر ٢٠٢٦` | `December 27, 2026` |

Later phases add formats here, such as money in phase 06. Messages use named formats only.
