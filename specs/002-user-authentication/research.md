# Research: User Authentication

Decisions behind [plan.md](./plan.md). Better Auth facts come from reading the source of version 1.7.32 and from a throwaway trial on 2026-12-28. The trial used Better Auth's in-memory store, **not** PostgreSQL, Prisma or a running Next.js app.

## R1. Do all flows work without an HTTP route? (T500-Q1)

- **Decision**: Continue with T500 as written. The first implementation task repeats the check with Prisma, PostgreSQL and real Next.js cookies.
- **Rationale**: In the trial, sign-up, sign-in, sign-out, verification, resend, reset request, reset and session refresh all worked through `auth.api.*`.
- **Result (2026-12-28): T500-Q1 is settled.** Every flow, and rollback of a failed reset, passes on PostgreSQL (`tests/db/`). In real browsers, the login, logout and registration actions set and clear the cookie, the proxy renews it on a page visit, and login works with a cookie whose session has ended (`tests/e2e/login.spec.ts`). The check used the real pages instead of a temporary one.

## R2. Where the 30-minute session slides

- **Decision**: `expiresIn` is 30 minutes and `updateAge` is 0. `src/proxy.ts` refreshes the session on every page request (GET, prefetches excluded). Server Actions refresh it themselves. Page rendering reads the session with `disableRefresh`.
- **Rationale**:
  - Server Components can't set cookies. Better Auth would extend the database row but not the browser's cookie, so an active user would be logged out after 30 minutes.
  - Next.js 16 runs the proxy on Node.js, so it can reach the database and set cookies.
  - With `updateAge` above 0, activity soon after a refresh is ignored and the session ends early. The cost of 0 is one small write per page request, which suits one branch.
  - The proxy skips POST, so its cookie never competes with one that a login or logout action sets.
  - Prefetches are not user activity. Next.js hides its prefetch header from proxy code, so they are excluded in the proxy's `matcher`.
- **Alternatives considered**: refreshing only in actions (readers would be logged out); a browser timer calling an action (needs JavaScript, and keeps an abandoned page logged in); a longer-lived cookie (Better Auth always sets it to `expiresIn`).

## R3. Getting emails out of Better Auth

- **Decision**: Better Auth's email callbacks only record what happened (`verify`, `reset`, `verified`) in an `AsyncLocalStorage` outbox. The service runs the call, reads the outbox and sends the email.
- **Rationale**: `src/server/auth.ts` may not import email or services (T310-R1). It also keeps sending outside transactions (T210-R9) and lets the service choose the language.
- **Waiting**: resend waits for the result, because the page confirms it. Registration and reset requests don't wait. A reset request that waited would take longer for real accounts and so reveal them.
- **Alternatives considered**: letting `auth.ts` import the email module (breaks the layer rule); creating tokens ourselves (duplicates Better Auth).

## R4. Single-use verification links

- **Decision**: Treat a link as used unless the outbox contains `verified`.
- **Rationale**: Verification tokens are signed and not stored. Using one twice returns success both times, but `afterEmailVerification` runs only when the account actually changes.
- **Consequence**: `Engineering/database.md` says verification tokens are stored in `verification`. Only reset links are. Correct it during implementation.
- **Phase 09**: a token names the email address, so changing the address cancels older links.

## R5. Atomic password reset

- **Decision**: `auth.ts` exports one function that wraps `resetPassword` in Better Auth's `runWithTransaction`. In the same transaction it applies the user changes passed by the service (clear the lock, mark verified) and deletes the user's other reset links.
- **Rationale**: Better Auth already consumes the link, ends the sessions and changes the password in one transaction, and a nested call joins the outer one. The trial confirmed the result; rollback needs a PostgreSQL test. The rule stays in the service and the mechanism in `auth.ts`.
- **Needs**: `transaction: true` on the Prisma adapter (off by default), `revokeSessionsOnPasswordReset: true`, and `@better-auth/core` as a direct dependency.
- **Alternatives considered**: updating the user afterwards (a crash in between would leave the account locked).

## R6. Duplicate email, phone or National ID

- **Decision**: Look up all three before sign-up and return every field that is taken. If sign-up fails, look them up again. If one is now taken, return its field error; otherwise throw.
- **Rationale**: Better Auth replaces the database's unique-violation error with a general one, so the `P2002` mapping in `database.md` T10 can't be used. The unique indexes still guarantee the rule.

## R7. Lockout

- **Decision**: Check the lock, call Better Auth, then run one atomic statement. The failure statement changes a row only if it is not currently locked, and returns the new state so the lock is logged once.
- **Rationale**: This refines `database.md` T11, where failures already in progress could extend a lock. The spec says attempts during a lock don't.
- **Timing**: for a locked account, the service still hashes the submitted password, so the reply takes about as long as a normal failure. Better Auth already does this for unknown emails.
- **Known limit**: several guesses sent at the same instant can all pass the check before the fifth failure locks the account. The per-address limit (20 per 5 minutes) bounds this.

## R8. Client address

- **Decision**: Read `X-Forwarded-For`. Accept it only if it holds exactly one valid address; otherwise use `unknown`. Use Better Auth core's `normalizeIP` for IPv6 `/64`.
- **Rationale**: Caddy replaces the header by default. Next.js fills it from the connection when no proxy does, so local use works. End-to-end tests set it to give each test its own limit.
- **Phase 10**: Caddy must keep replacing the header, and the app's port must not be public.
- **Sessions**: Better Auth's own address tracking is turned off, because nothing needs it.

## R9. Logs

- **Decision**: Replace Better Auth's logger with one that writes only a fixed message for errors. A small `logSecurityEvent` writes the four events in FR-035 as one JSON line each.
- **Rationale**: Better Auth logs the email address when someone registers with an existing one. That breaks FR-035.

## R10. Reading the session in pages

- **Decision**: `src/server/session.ts` offers `getCurrentUser`, `requireMember` and `requireLibrarian`, cached per request with React's `cache`. Components that use them sit inside `<Suspense>`.
- **Rationale**: Cache Components is on, so reading cookies outside `<Suspense>` fails the build. Services can't import `next/headers`, so the helper sits beside them.
- **Wrong role**: `requireLibrarian` calls `notFound()`. `forbidden()`, named in `Engineering/architecture.md`, is still experimental in Next.js 16.5.
- **Alternatives considered**: `use cache: private` (could show a stale login state after logout).

## R11. Forms and redirects

- **Decision**: Forms use `useActionState`. Failed results carry the non-password values back. Login and registration load the next page in full when JavaScript is on, and redirect otherwise, like the phase 01 language switcher.
- **Rationale**: React clears a form after its action runs, and the form must keep values without JavaScript too. A full load is needed because login can change the language, and a client-side redirect would leave `<html lang dir>` wrong.
- **Without JavaScript**: forms, registration, login, logout and email confirmation work. Streamed content never appears, so the account pages render in one piece and the header offers all three account actions. Two limits remain on Next.js 16.5: the verification notice doesn't show on prerendered pages, and a visitor who opens a login-only page gets an empty page instead of the login page. The protected content isn't sent.

## R12. First librarian

- **Decision**: `prisma/seed.ts`, run by `pnpm db:seed` with `tsx --conditions=react-server`. It checks its own `LIBRARIAN_*` settings with the registration schema, hashes with Better Auth's `hashPassword`, and creates the user and credential in one transaction. If any librarian exists, it does nothing.
- **Rationale**: T400-R8 and T500-R10 name this file, and T300-R13 names the `tsx` command. Using sign-up and then changing the role would take several steps and send an email.

## R13. Versions

- **Decision**: Pin `better-auth` and `@better-auth/core` to exactly 1.7.32. Add `tsx` for development.
- **Rationale**: R3 to R5 rely on behaviour that a minor release could change. Better Auth lists Next.js 16, Prisma 7 and React 19 as supported. Its telemetry is turned off explicitly.
