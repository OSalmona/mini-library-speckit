# Phase 02 — Authentication

| Field | Value |
|-------|-------|
| Depends on | 01 |
| PRD | [P002](../prds/P002-authentication.md) |
| TDRs | T500, T510, T600, T300-R12 |

## Goal
A visitor registers with their identity details, verifies their email, logs in and out, and can recover a forgotten password.

## In scope
- **P002-FR01–FR07**: registration (BR-07, BR-10, BR-11).
- **P002-FR08–FR10**: email verification and resend.
- **P002-FR11–FR14**: login, lockout, and return to the previous page.
- **P002-FR15–FR16**: password reset.
- **P002-FR17–FR19**: logout, 30-minute idle timeout, login-only pages.
- Per-IP rate limits (T510-R5).
- Language preference saved on the account and used for emails (P001-FR01, T110-R8).
- The first librarian account, created by the seed script (P002-D11), and the `requireMember()` and `requireLibrarian()` helpers.
- Tables: `user`, `session`, `account`, `verification`, `auth_rate_limit`.

## Not in this phase
- Blocking an unverified member from borrowing (P002-AC5): phase 05. This phase shows the "Verify your email" notice and Resend.
- Changing email, phone or National ID (P002-FR20–FR22): phase 09.

## Acceptance
P002-AC1, AC2, AC3, AC4, AC6, AC7, AC9, AC11, AC12, plus the test list in T510-R10.

## Questions to settle first
- ~~Does a successful password reset also clear a login lock?~~ Yes → P002-D17.

## Planning notes
- **Start with T500-Q1.** Prove that sign-up, sign-in, sign-out, verification, reset and session refresh all work through `auth.api.*` with no HTTP route. If one doesn't, stop work on that flow and ask the project owner.
- Check that the idle timeout really slides: Server Components can't set cookies, so confirm where the session is refreshed.
- Database design: `Engineering/database.md` T10, T11 and T14.

## Prompts

```text
/speckit-specify Phase 02 Authentication, from phases/02-authentication.md and prds/P002-authentication.md. Cover P002-FR01 to P002-FR19: registration, email verification, login with lockout, password reset, logout and session expiry, plus rate limiting. Inherit the acceptance criteria listed in the phase file and cite IDs. Exclude everything under "Not in this phase".
```

```text
/speckit-plan Follow phases/02-authentication.md, T500, T510, T600, T300 and T310 in tdrs/, and Engineering/database.md (sections 3.1 and 5.5) as fixed technical context. Make the T500-Q1 check the first task.
```
