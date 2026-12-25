# T510 — Login Lockout and Rate Limiting

| Field | Value |
|-------|-------|
| Status | Accepted |
| Date | 2026-12-25 |
| Deciders | Project owner |
| Supersedes | T500-R6; refines T500-R2 |
| Related | T200, T210, T300, T310, T500, T700, P002 |

## Context
P002 requires an account lock after 5 consecutive failed logins (P002-D9, P002-FR13), and rate limits on login, registration, resend-verification and password reset (P002 non-functional requirements).
T500-R6 had two problems:
- It put the lockout logic in the sign-in Server Action. T300-R6 and T310 keep business rules in services.
- It relied on Better Auth's built-in rate limiter as the per-IP guard. Better Auth's [documentation](https://www.better-auth.com/docs/concepts/rate-limit) says server-side requests made through `auth.api` are not rate limited. We call only `auth.api` and mount no HTTP handler (T500-R2), so that limiter would never run.

## Decision
- **Lockout** is business logic in the auth **service**. The Server Action only calls it.
- **Rate limiting** is our own per-IP limiter, with counters in **PostgreSQL**. Better Auth's limiter is not relied on.

## Rules
| ID | Rule |
|----|------|
| T510-R1 | Lockout and rate-limit logic lives in `src/server/services/auth.ts`. Actions stay thin (T310-R8): they parse input, call one service function and return its result. |
| T510-R2 | For the flows in R5, the **service** calls `auth.api.*`, not the action. This refines T500-R2. Everything else in T500-R2 still applies: no HTTP handler is mounted. |
| T510-R3 | The sign-in service checks `lockedUntil` before calling Better Auth. A failed login adds 1 to the counter, and the 5th consecutive failure locks the account for 15 minutes. A successful login resets the counter. The first failure after a lock has expired counts as 1 (P002-D16). While the account is locked, the service returns the same error as for a wrong password (P002-D15). Both updates are single atomic statements (T210-R5). |
| T510-R4 | The rate limit is checked **before** the account lookup and before any call to Better Auth or the email module. Every attempt counts, whether or not it succeeds. |
| T510-R5 | Default limits per IP address: **login** 20 per 5 minutes, **registration** 20 per hour, **resend verification** 5 per hour, **password-reset request** 5 per hour, **setting a new password** 10 per hour. They are named constants, so they can be tuned without a new TDR. |
| T510-R6 | Counters live in the `auth_rate_limit` table, one row per flow and IP address. One atomic `INSERT … ON CONFLICT DO UPDATE … RETURNING` counts the attempt. It commits on its own, so a later failure never undoes the count. |
| T510-R7 | The action reads the client IP from the request headers and passes it to the service as a plain value (T310-R1). The address comes only from the header set by our Caddy proxy (T700), which must replace any value sent by the client. IPv6 addresses are counted per `/64` network. If no valid address is found, the attempt uses one shared `unknown` counter; it is never let through uncounted. |
| T510-R8 | Over the limit, the service returns the message key `auth.tooManyAttempts`. The response is the same whether or not the account exists (P002-FR12, P002-FR15). |
| T510-R9 | Rows whose window started more than 24 hours ago are deleted by the service when it counts an attempt. IP addresses are not kept longer than needed for this purpose. |
| T510-R10 | Tests against the real test database cover: the 5th failure locks, a correct password is rejected while locked, a success resets the counter, a failure after the lock expires counts as 1, concurrent failures are all counted, each limit blocks the next attempt, and a new window allows attempts again. |

## Alternatives considered
| Option | Why not chosen |
|--------|----------------|
| Better Auth's built-in limiter | Doesn't apply to `auth.api` calls, so it would protect nothing here. |
| Mount Better Auth's HTTP handler to get its limiter | Goes against T300-R2 and T500-R2, and adds a second public entry point. |
| Redis counters | Adds a datastore (T200-R1) for a small amount of data. |
| In-memory counters | Lost on every restart or deploy, and not shared between processes. |
| Rate limiting in Caddy | Needs a non-standard Caddy module, and Server Actions post to page URLs, so the proxy can't easily tell the flows apart. |
| Lockout only, with no per-IP limit | Doesn't stop one client from trying many accounts or sending many emails, and P002 requires rate limits. |

## Consequences
**Positive**
- P002's rate-limit requirement is actually met.
- Lockout and limits sit with the other business rules and are tested the same way.
- No new infrastructure.

**Negative / trade-offs**
- This is custom security code that we must maintain and test.
- Each attempt costs one extra database write.
- People on one shared network, such as the library's Wi-Fi, share a limit. The defaults allow for this and can be raised.

## Open points
All resolved (2026-12-25):

| ID | Point | Resolution |
|----|-------|-----------|
| T510-Q1 | What a user sees while their account is locked | The generic "Invalid email or password" → P002-D15, T510-R3 |

## Change history
| Date | Change |
|------|--------|
| 2026-12-25 | Created and accepted. Supersedes T500-R6. |
| 2026-12-25 | T510-Q1 resolved (P002-D15). R3: fresh attempts after a lock expires (P002-D16). |
