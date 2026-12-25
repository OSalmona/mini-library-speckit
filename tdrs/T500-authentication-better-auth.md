# T500 — Authentication: Better Auth

| Field | Value |
|-------|-------|
| Status | Accepted |
| Date | 2026-12-23 |
| Deciders | Project owner |
| Supersedes | — |
| Related | T300, T400, T510, T600, P002 |

## Context
P002 requires email-and-password registration, required email verification before borrowing (P002-D4), password reset by email (P002-D5), lockout after 5 failed logins (P002-D9), a 30-minute idle timeout (P002-D10), extra user fields (phone, National ID), and a Librarian role (P001-D4). T300 says all mutations are Server Actions with no Route Handlers. This TDR answers T300-Q3.

## Decision
Use **Better Auth** with its **Prisma adapter** (T400) and the **email & password** method. Auth flows are called from **our Server Actions** through Better Auth's server API (`auth.api.*`), using the `nextCookies()` plugin so cookies are set from actions.

## Rules
| ID | Rule |
|----|------|
| T500-R1 | The auth instance lives in `src/server/auth.ts` (server-only). Its tables (user, session, account, verification) are part of `schema.prisma` and created by migrations (T400-R2). |
| T500-R2 | **No Better Auth HTTP handler is mounted.** There is no `app/api/auth/[...all]/route.ts`. Sign-up, sign-in, sign-out, verification, password reset and email change are Server Actions in `src/actions/auth.ts` that call `auth.api.*` (T300-R1, T300-R2). *Refined by T510-R2: for rate-limited flows, the service makes the `auth.api.*` call.* |
| T500-R3 | Email and password sign-up requires email verification before borrowing (BR-05). Verification and reset emails are sent through T600. Their links point to **our own pages** (`/[locale]/verify-email?token=…`, `/[locale]/reset-password?token=…`), and those pages confirm through a Server Action (T300-R12). |
| T500-R4 | Token lifetimes: verification **24 hours**, reset **1 hour** (P002-D13). |
| T500-R5 | Extra user fields (`phone`, `nationalId`, `role`, `locale`, `failedLoginCount`, `lockedUntil`) are declared as Better Auth `additionalFields`, backed by Prisma columns with unique indexes (T200-R12). Members can't set `role` at sign-up; it defaults to `MEMBER` (P002-D11). |
| T500-R6 | *Superseded by T510: lockout lives in the auth service, and rate limiting is our own because Better Auth's limiter does not cover `auth.api` calls.* ~~**Account lockout** (P002-D9) is our own logic in the sign-in Server Action. It checks `lockedUntil` before calling Better Auth, counts failures, and locks for 15 minutes after 5 failures. Better Auth's built-in rate limiting is also enabled as a per-IP guard.~~ |
| T500-R7 | **Idle timeout** (P002-D10) uses a sliding session: a short `expiresIn` (30 minutes) with a refresh on activity (`updateAge`). Changing a password ends all sessions (P002-FR16). |
| T500-R8 | Every Server Action and protected page gets the session on the server (`auth.api.getSession({ headers })`) through a helper such as `requireMember()` or `requireLibrarian()` (T300-R4). |
| T500-R9 | Passwords are hashed by Better Auth's built-in algorithm (scrypt), which meets the "strong salted hash" requirement in P002. Raw passwords are never logged. |
| T500-R10 | Librarian accounts are created only by `prisma/seed.ts` or an admin script (P002-D11), never by sign-up. |

## Alternatives considered
| Option | Why not chosen |
|--------|----------------|
| Auth.js (NextAuth) v5, credentials provider | Verification, reset and lockout would all be hand-built. The credentials provider is deliberately limited. |
| Custom sessions | Full control, but more security-sensitive code to write and maintain. |
| Hosted auth (Clerk, Auth0) | External dependency and cost. Harder to store National ID and phone with our rules. |

## Consequences
**Positive**
- Verification, reset, sessions and hashing are built in. Our code covers only Mini Library's rules.
- The auth tables are in our Postgres database and Prisma schema, so they're easy to join with loans and fines.

**Negative / trade-offs**
- Not mounting the HTTP handler goes against Better Auth's usual setup. Client-side helpers (`authClient`) are unavailable, and every flow must go through `auth.api.*` in Server Actions.
- Lockout is custom code and must be tested (P002-AC6, lockout case).

## Open points
| ID | Point | Resolution |
|----|-------|-----------|
| T500-Q1 | A Better Auth flow might not work without its HTTP route | **Check during scaffolding. If any flow needs the route, stop and bring the finding to the project owner for a decision.** The route is not mounted until then. (Decided 2026-12-23) |

## Change history
| Date | Change |
|------|--------|
| 2026-12-23 | Created and accepted (resolves T300-Q3). |
| 2026-12-23 | T500-Q1: the project owner decides at the time if the HTTP route turns out to be needed. |
| 2026-12-25 | R6 superseded by T510; R2 refined by T510-R2. |
