# Contract: Server Modules

Signatures are a guide to shape. Later phases rely on the session helpers.

## `src/server/session.ts`: session helpers for pages and actions

| Function | Result |
|----------|--------|
| `getCurrentUser({ extend })` | `CurrentUser` or `null` |
| `requireMember({ locale, returnTo, extend })` | `CurrentUser`, or a redirect to login with `returnTo` |
| `requireLibrarian({ locale, returnTo, extend })` | As above; a logged-in member gets the not-found page |

- `CurrentUser` is `{ id, name, email, emailVerified, role, locale }`. It never holds a phone number or National ID.
- Use React's `cache` on an inner function that takes `extend` as a plain boolean. Caching a function that takes an object would never reuse a result.
- `requireMember` accepts **any logged-in user**, including librarians (P001 roles table).
- During page rendering, call these inside `<Suspense>`. In actions, call them first (T310-R8). Actions pass `extend: true`, because the proxy skips POST requests. Page rendering never does, because it can't set cookies.

## `src/server/services/auth.ts`

| Function | Notes |
|----------|-------|
| `register(input, clientIp)` | Limit → duplicates → sign-up → email |
| `signIn(input, clientIp)` | Limit → lock → sign-in → counter |
| `signOut(headers)` | |
| `verifyEmail(token)` | |
| `resendVerification(user, clientIp)` | |
| `requestPasswordReset(input, clientIp)` | Same result for every address |
| `resetPassword(input, clientIp)` | One transaction (research R5) |
| `getSessionUser(headers, { extend })` | Extends the session only when `extend` is true; the default is false |
| `refreshSession(headers)` | Extends; returns the cookies to set |

- `headers` is a standard `Headers` object passed in as a value. The service imports nothing from Next.js.
- The limit is checked before any account lookup (T510-R4). Limits are named constants with the values in T510-R5.

`src/server/services/users.ts` has `saveLocale(userId, locale)`.

## Repositories

- `users.ts`: `findTakenIdentity`, `findLoginState`, `recordFailedLogin`, `resetFailedLogins`, `updateLocale`
- `auth-rate-limit.ts`: `countAttempt`, `deleteExpiredAttempts`

## `src/server/auth.ts`

Exports `auth`, `withAuthEvents(fn)` (runs `fn` and returns its result plus the outbox) and `resetPasswordWith(input, userChanges)`. Only `services/auth.ts` imports it.

Settings that must not be lost: `transaction: true` on the adapter, `revokeSessionsOnPasswordReset`, `updateAge: 0`, address tracking off, telemetry off, the custom logger, and `nextCookies()` as the last plugin.

## `src/proxy.ts`

Keeps its phase 01 job. For GET page requests that have a session cookie, it also calls `refreshSession` and copies the returned cookies to the response. If the refresh fails unexpectedly, the page still loads. It makes **no** access decisions.

## Security log: `src/server/security-log.ts`

One JSON line per event: `time`, `event`, and `accountId` or `flow`.

| `event` | Extra field |
|---------|-------------|
| `account-locked` | `accountId` |
| `limit-reached` | `flow` |
| `password-reset` | `accountId` |
| `email-failed` | `accountId`, `code` |

`sendEmail` takes an optional `accountId` for the last one.

## Settings

| Name | Rule |
|------|------|
| `BETTER_AUTH_SECRET` | Required, at least 32 characters |
| `BETTER_AUTH_URL` | Required: the site's public address, without a path. HTTPS, unless the host is local |

`pnpm db:seed` alone also needs `LIBRARIAN_NAME`, `LIBRARIAN_EMAIL`, `LIBRARIAN_PHONE`, `LIBRARIAN_NATIONAL_ID` and `LIBRARIAN_PASSWORD`, plus an optional `LIBRARIAN_LOCALE` (`ar` by default). The app never reads them. `.env.example` lists them empty.

## Lint changes

- `src/proxy.ts` and `src/server/session.ts` may import services.
- Only `src/server/services/auth.ts` and `prisma/seed.ts` may import Better Auth or `src/server/auth.ts`.
