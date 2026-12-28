---
description: "Task list for the User Authentication feature"
---

# Tasks: User Authentication

**Input**: [Design documents](./)

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Included, because Constitution VI and T510-R10 require them. Write each story's tests first and see them fail before implementing.

**Organization**: Tasks are grouped by user story. Stories 3, 4 and 5 share priority P2; Story 5 comes first because login must not ship without lockout.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on unfinished tasks)
- **[Story]**: The user story the task belongs to
- Before writing Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (`AGENTS.md`)
- "Actions contract" means `contracts/pages-and-actions.md`; "modules contract" means `contracts/server-modules.md`
- Every task that adds text adds it to both `messages/ar.json` and `messages/en.json`

---

## Phase 1: Setup

**Purpose**: Owner decisions, dependencies and settings

- [x] T001 Get the project owner's decision on both rows of Complexity Tracking in `specs/002-user-authentication/plan.md`. Record the proxy exception there, and make the Principle III amendment in `.specify/memory/constitution.md` with its version and date. **Stop here until both are decided**
- [X] T002 Add `better-auth` and `@better-auth/core` at exactly `1.7.32` and the dev dependency `tsx` in `package.json`, plus the script `db:seed` (`tsx --conditions=react-server prisma/seed.ts`)
- [X] T003 [P] Add tests for `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` to `tests/unit/env.test.ts`: missing, too short, with a path, and HTTP on a non-local host
- [X] T004 Add both settings to `src/server/env-schema.ts` per the modules contract, to `.env.test` (port 3100, a test-only secret) and to `.env.example` with the empty `LIBRARIAN_*` values (depends on T003)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The database, Better Auth, limits, session helpers and form parts that every story uses

**⚠️ CRITICAL**: No user story can start until this phase is complete.

### Database and Better Auth

- [X] T005 Add the enums and the models `User`, `Session`, `Account`, `Verification` and `AuthRateLimit` to `prisma/schema.prisma`, with snake_case names (T400-R9). Follow `data-model.md` for `user.id`, `user.name`, `user.email`, `user.email_verified`, `user.image`, `user.phone`, `user.national_id`, `user.role`, `user.locale`, `user.failed_login_count`, `user.locked_until`, `user.created_at`, `user.updated_at`, `session.token`, `session.expires_at`, `session.user_id`, `session.ip_address`, `account.provider_id`, `account.password`, `account.user_id`, `verification.value`, `auth_rate_limit.flow`, `auth_rate_limit.client_ip`, `auth_rate_limit.window_start` and `auth_rate_limit.attempts`
- [X] T006 Create `prisma/migrations/<timestamp>_authentication/migration.sql` with `prisma migrate dev --create-only`, then add as raw SQL before applying it, each with a comment citing its rule, the checks that `data-model.md` defines for `user.phone`, `user.national_id`, `user.failed_login_count` and `auth_rate_limit.attempts` (depends on T005)
- [X] T007 Add constraint tests to `tests/db/auth-constraints.test.ts`: duplicate email in another letter case, duplicate phone and National ID, and each check (BR-07, BR-10, BR-11) (depends on T006)
- [X] T008 Once `tdrs/T520-session-refresh-and-auth-transactions.md` is accepted, create `src/server/auth.ts`: the Better Auth instance, the outbox `withAuthEvents` and `resetPasswordWith`, with every setting listed in the modules contract. Keep `session.ip_address` empty as `data-model.md` requires. Limit `user.role`, `user.failed_login_count` and `user.locked_until` to server use, and hide the fields that `data-model.md` marks `returned: false` (research R3, R5, R9) (depends on T004, T006)
- [X] T009 Prove T500-Q1 on PostgreSQL in `tests/db/auth-flows.test.ts`: sign-up, sign-in, sign-out, verification, resend, reset and session refresh through `auth.api.*`; a used verification link gives no `verified` event; and a reset forced to fail after the password change leaves the password, sessions, link and user unchanged (depends on T008)
- [X] T010 Prove cookies in a real browser with a temporary page, action and proxy call: login, logout, refresh on a page visit, and login straight after a session expires. Record the results under R1 in `specs/002-user-authentication/research.md`, then delete the temporary code. **If any flow fails here or in T009, stop and ask the project owner** (depends on T009)

### Shared modules

- [X] T011 [P] Update `eslint.config.mjs` with the lint changes in the modules contract, and add a failing sample for each to `tests/lint/rules.test.ts`
- [X] T012 [P] Add tests to `tests/unit/client-ip.test.ts`, then create `src/lib/client-ip.ts`: exactly one valid address, IPv6 as `/64`, and `unknown` for none, several or malformed (research R8)
- [X] T013 [P] Add tests to `tests/unit/security-log.test.ts`, then create `src/server/security-log.ts` with the four events in the modules contract (FR-035)
- [X] T014 Add an optional `accountId` to `src/server/email/send.ts` and log failures as `email-failed`; update `tests/db/email.test.ts` (depends on T013)
- [X] T015 Create `src/server/repositories/auth-rate-limit.ts` with `countAttempt` and `deleteExpiredAttempts` per `Engineering/database.md` T14 and the `auth_rate_limit` section of `data-model.md` (depends on T006)
- [X] T016 Create `src/server/services/auth.ts` with the T510-R5 limits as named constants, a shared limit check that logs `limit-reached`, `getSessionUser` and `refreshSession` (depends on T008, T013, T015)
- [X] T017 Create `src/server/session.ts` with `getCurrentUser`, `requireMember` and `requireLibrarian` per the modules contract (research R10) (depends on T011, T016)
- [X] T018 Create `src/lib/schemas/auth.ts` with the shared field rules from "Input rules" in `data-model.md`, for `user.name`, `user.email`, `user.phone`, `user.national_id` and the password. Move the return-address rule out of `src/lib/schemas/locale.ts` so both files share it. Test valid and invalid values in `tests/unit/auth-schemas.test.ts`, including Arabic-Indic digits and passwords left exactly as typed
- [X] T019 [P] Create `src/components/ui/input.tsx`, `src/components/ui/label.tsx` and `src/components/ui/form-field.tsx`: errors linked to their field for screen readers, logical utilities only
- [X] T020 [P] Create `src/components/auth/use-auth-form.ts`: `useActionState`, kept values from the result, and a full page load on success when JavaScript is on (research R11)
- [X] T021 [P] Add shared auth helpers to `tests/e2e/helpers.ts`: a unique `X-Forwarded-For` per test, unique valid identity details, and reading an email from the local inbox
- [X] T022 Pass the `auth` message group to the browser in `src/app/[locale]/layout.tsx`, and add the shared `auth` and `validation` error keys from the actions contract to `messages/ar.json` and `messages/en.json`

**Checkpoint**: T500-Q1 is settled on the real stack, and the shared parts pass their tests.

---

## Phase 3: User Story 1 - Create an account (Priority: P1) 🎯 MVP

**Goal**: A visitor registers, is logged in, and receives a verification email.

**Independent Test**: Register with valid details and check the account, session and email. Then submit each invalid and duplicate detail.

### Tests for User Story 1

- [X] T023 [P] [US1] Service tests in `tests/db/register.test.ts`: P002-AC1, AC2, AC3 and AC9; all three duplicates together; 20 simultaneous registrations for each unique field (SC-003); no role from input; success when email can't be sent; nothing private in the logs
- [X] T024 [P] [US1] Action tests in `tests/unit/register-action.test.ts`: invalid input never reaches the service, result shape, and `values` without passwords
- [X] T025 [P] [US1] End-to-end tests in `tests/e2e/register.spec.ts` in both languages: success, field errors with kept values (P002-AC4, FR07), Arabic-Indic digits, JavaScript off, a logged-in user sent home, and `checkScreen`

### Implementation for User Story 1

- [X] T026 [P] [US1] Create `src/server/email/templates/verify-email.ts`: subject, HTML and plain text in both languages, right to left for Arabic, stating the 24-hour limit (T600-R3)
- [X] T027 [P] [US1] Create `src/server/repositories/users.ts` with `findTakenIdentity`, which checks `user.email`, `user.phone` and `user.national_id` as normalised in `data-model.md`
- [X] T028 [US1] Add `register` to `src/server/services/auth.ts`: limit, duplicate lookup, sign-up, second lookup on failure, and the email sent without waiting (research R3, R6) (depends on T026, T027)
- [X] T029 [US1] Add the registration schema to `src/lib/schemas/auth.ts` and `registerAction` to `src/actions/auth.ts`, marked public (depends on T028)
- [X] T030 [US1] Create `src/components/auth/register-form.tsx` and `src/app/[locale]/register/page.tsx`; send logged-in users to the home page (depends on T029)
- [X] T031 [US1] Create `src/components/account-menu.tsx` with a **Register** link for visitors and the user's name when logged in, and add it to `src/components/site-header.tsx` inside `<Suspense>` (depends on T017)

**Checkpoint**: A visitor can register and is logged in, in both languages.

---

## Phase 4: User Story 2 - Log in and out (Priority: P1)

**Goal**: Users log in, return to where they were, log out, and are logged out after 30 idle minutes.

**Independent Test**: With an existing account, log in, log out, open a login-only page while logged out, and let a session expire.

### Tests for User Story 2

- [X] T032 [P] [US2] Service tests in `tests/db/sign-in.test.ts`: success, the same result for a wrong password and an unknown email (P002-AC6), and a session refused after logout
- [X] T033 [P] [US2] Service tests in `tests/db/session.test.ts`: refused after 30 idle minutes, extended by `refreshSession` and by `getSessionUser` with `extend`, and not extended by `getSessionUser` alone. Set `session.expires_at` directly to simulate time. Also check that no session result holds a phone number or National ID (FR-029)
- [X] T034 [P] [US2] Action tests in `tests/unit/session-actions.test.ts` for `loginAction` and `logoutAction`, and tests in `tests/unit/session-helpers.test.ts` for `requireMember` and `requireLibrarian`: visitor, member, librarian, and `extend` passed on
- [X] T035 [P] [US2] Proxy tests in `tests/unit/proxy.test.ts`: refreshes only GET requests with a session cookie, copies the cookies, still loads the page if the refresh fails, and keeps the phase 01 language redirects
- [X] T036 [P] [US2] End-to-end tests in `tests/e2e/login.spec.ts` in both languages: login, logout from any page, return to a login-only page (P002-FR19), an outside return address ignored, a renewed cookie on a page visit, a member refused a librarian page, a logged-in user sent home, JavaScript off, and `checkScreen`

### Implementation for User Story 2

- [X] T037 [US2] Add `signIn` (limit, then sign-in) and `signOut` to `src/server/services/auth.ts`
- [X] T038 [US2] Add the login schema to `src/lib/schemas/auth.ts`, and `loginAction` and `logoutAction` to `src/actions/auth.ts` (depends on T037)
- [X] T039 [US2] Create `src/components/auth/login-form.tsx` and `src/app/[locale]/login/page.tsx`, parsing `returnTo` with the schema; send logged-in users to the home page (depends on T038)
- [X] T040 [US2] Call `refreshSession` from `src/proxy.ts` and exclude prefetches in its `matcher` (research R2) (depends on T016)
- [X] T041 [US2] Add **Log in**, carrying the current address, and **Log out** to `src/components/account-menu.tsx` (depends on T031, T038)
- [X] T042 [P] [US2] Create the test-only pages `src/app/[locale]/e2e-member/page.e2e.tsx` and `src/app/[locale]/e2e-librarian/page.e2e.tsx`

**Checkpoint**: Login, logout, the idle timeout and login-only pages work. Don't release before Phase 5.

---

## Phase 5: User Story 5 - Protection against guessing and abuse (Priority: P2)

**Goal**: Repeated failures lock an account, and every sensitive form is limited, without revealing which accounts exist.

**Independent Test**: Fail login 5 times and try the correct password during and after the lock. Then exceed each limit from one address.

### Tests for User Story 5

- [X] T043 [P] [US5] Lockout tests in `tests/db/lockout.test.ts`: every lockout case in T510-R10, P002-AC11 and AC12, attempts during a lock change nothing, the lock is logged once, and the raw SQL on its own
- [X] T044 [P] [US5] Limit tests in `tests/db/rate-limit.test.ts`: the boundary of each T510-R5 limit, a new window, simultaneous attempts, separate flows and addresses, the shared `unknown` counter, counting before the account lookup, and deletion after 24 hours (T510-R9)
- [X] T045 [P] [US5] End-to-end test in `tests/e2e/lockout.spec.ts` in both languages: a locked account and an unknown email show the same message, and so does a limited address

### Implementation for User Story 5

- [X] T046 [US5] Add `findLoginState`, `recordFailedLogin` and `resetFailedLogins` to `src/server/repositories/users.ts`, using the statement in `data-model.md` for `user.failed_login_count` and `user.locked_until`
- [X] T047 [US5] Add the lock check, the dummy password hash, the counters and the `account-locked` event to `signIn` in `src/server/services/auth.ts` (research R7) (depends on T046)

**Checkpoint**: Login is safe to release.

---

## Phase 6: User Story 3 - Verify an email address (Priority: P2)

**Goal**: A member confirms their address from the email, and can ask for another.

**Independent Test**: Register, confirm from the inbox, and check the account. Repeat with used, expired and altered links, and with Resend.

### Tests for User Story 3

- [X] T048 [P] [US3] Service tests in `tests/db/verify-email.test.ts`: valid, used, expired and altered links; resend; resend when already verified; and resend when email fails
- [X] T049 [P] [US3] Action tests in `tests/unit/verify-actions.test.ts` for `verifyEmailAction` and `resendVerificationAction`, including a visitor sent to login
- [X] T050 [P] [US3] End-to-end tests in `tests/e2e/verify-email.spec.ts` in both languages: opening the link changes nothing, confirming verifies, the notice appears on every page and then goes, Resend, and `checkScreen`

### Implementation for User Story 3

- [X] T051 [US3] Add `verifyEmail` and `resendVerification` to `src/server/services/auth.ts` (research R3, R4)
- [X] T052 [US3] Add the token schema to `src/lib/schemas/auth.ts`, and `verifyEmailAction` and `resendVerificationAction` to `src/actions/auth.ts`; revalidate the layout after verifying so the notice goes (depends on T051)
- [X] T053 [US3] Create `src/components/auth/verify-email-form.tsx` and `src/app/[locale]/verify-email/page.tsx`, with no referrer and no indexing (depends on T052)
- [X] T054 [US3] Create `src/components/verification-notice.tsx` and show it below the header in `src/app/[locale]/layout.tsx` inside `<Suspense>` (depends on T052)

**Checkpoint**: Verification works from the inbox in both languages.

---

## Phase 7: User Story 4 - Recover a forgotten password (Priority: P2)

**Goal**: A user sets a new password from an emailed link, which ends every session.

**Independent Test**: Request a reset for a known and an unknown email, set a new password, and check that the old password, sessions and link stop working.

### Tests for User Story 4

- [X] T055 [P] [US4] Service tests in `tests/db/password-reset.test.ts`: P002-AC7; the same result for an unknown email; all sessions ended; lock cleared (P002-D17); email verified (P002-D18); other reset links cancelled; expired and altered links; the same result when the email can't be sent; and the `password-reset` event
- [X] T056 [P] [US4] Action tests in `tests/unit/reset-actions.test.ts` for `requestPasswordResetAction` and `resetPasswordAction`; an invalid password doesn't use up the link
- [X] T057 [P] [US4] End-to-end tests in `tests/e2e/password-reset.spec.ts` in both languages: the full journey from the login page with two logged-in browsers, a used link, and `checkScreen` on both pages

### Implementation for User Story 4

- [X] T058 [P] [US4] Create `src/server/email/templates/reset-password.ts` in both languages, stating the 1-hour limit (T600-R3)
- [X] T059 [US4] Add `requestPasswordReset`, which doesn't wait for the email, and `resetPassword`, which uses `resetPasswordWith`, to `src/server/services/auth.ts` (research R5) (depends on T058)
- [X] T060 [US4] Add both schemas to `src/lib/schemas/auth.ts`, and `requestPasswordResetAction` and `resetPasswordAction` to `src/actions/auth.ts` (depends on T059)
- [X] T061 [US4] Create `src/components/auth/forgot-password-form.tsx` and `src/app/[locale]/forgot-password/page.tsx`, and link to it from `src/components/auth/login-form.tsx` (depends on T060)
- [X] T062 [US4] Create `src/components/auth/reset-password-form.tsx` and `src/app/[locale]/reset-password/page.tsx`, with no referrer and no indexing (depends on T060)

**Checkpoint**: A forgotten password needs no staff help.

---

## Phase 8: User Story 6 - Language follows the account (Priority: P3)

**Goal**: The account keeps the user's language for emails and new devices.

**Independent Test**: Register in English, switch to Arabic, request another email, then log in from a clean browser.

### Tests for User Story 6

- [X] T063 [P] [US6] Extend `tests/unit/set-locale-action.test.ts` (saves for logged-in users, not for visitors) and `tests/unit/session-actions.test.ts` (the FR-037 cases)
- [X] T064 [P] [US6] End-to-end test in `tests/e2e/account-language.spec.ts`: all four Story 6 scenarios, including `lang` and `dir` after login changes the language

### Implementation for User Story 6

- [X] T065 [US6] Add `updateLocale` to `src/server/repositories/users.ts` for `user.locale` in `data-model.md`, and create `src/server/services/users.ts` with `saveLocale`
- [X] T066 [US6] Call `saveLocale` from `setLocaleAction` in `src/actions/locale.ts`, and remove its comment about the phase 01 exception (depends on T065)
- [X] T067 [US6] Apply FR-037 in `loginAction` in `src/actions/auth.ts`, and update the comment in `src/i18n/routing.ts` that says only the language switcher writes the cookie

**Checkpoint**: Emails and new devices use the account's language.

---

## Phase 9: User Story 7 - The first librarian account (Priority: P3)

**Goal**: One command creates the first librarian.

**Independent Test**: Run the command twice on an empty database, then log in as the librarian.

### Tests for User Story 7

- [X] T068 [P] [US7] Tests in `tests/db/seed.test.ts`: creates one verified librarian who can sign in, changes nothing the second time, names bad settings without their values, and fails clearly if a member already has the email

### Implementation for User Story 7

- [X] T069 [US7] Create `prisma/seed.ts` per research R12, writing `user.role`, `user.email_verified`, `account.provider_id` and `account.password` as defined in `data-model.md`

**Checkpoint**: Phase 03 has a librarian to build on.

---

## Phase 10: Polish & Cross-Cutting Concerns

- [X] T070 [P] Correct `Engineering/database.md`: T10 (duplicate detection), T11 (the failure statement), the `verification` description and the unused session address
- [X] T071 [P] Correct `Engineering/architecture.md`: the import table and folder list (`src/proxy.ts`, `src/server/session.ts`, `src/server/security-log.ts`), and `notFound()` instead of `forbidden()`
- [X] T072 [P] Add the new settings, `pnpm db:seed` and the auth pages to `README.md`
- [X] T073 [P] Add to `phases/10-go-live.md` that Caddy must replace `X-Forwarded-For`, the app's port must stay private, and access logs must not record link tokens
- [X] T074 Search all output of the `tests/db/` and `tests/e2e/` runs, including the app server's, for the test passwords, emails, phones, National IDs and tokens (SC-008), and fix any leak
- [X] T075 Run `pnpm lint`, `pnpm typecheck`, `pnpm test:unit`, `pnpm test:db` and `pnpm test:e2e`, and fix every failure
- [ ] T076 Do every manual scenario in `specs/002-user-authentication/quickstart.md` in both languages, including the keyboard check
- [ ] T077 Ask an Arabic reader to review the new text in `messages/ar.json` and both emails
- [X] T078 Set the status of phase 02 in `phases/README.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (1)** → **Foundational (2)** → all stories. T001 (settled) and T010 are stop points.
- **Polish (10)** comes after every story.

### User Story Dependencies

| Story | Needs | Why |
|-------|-------|-----|
| US1 | Phase 2 | |
| US2 | Phase 2, and T031 for the header | Tests can create accounts without US1 |
| US5 | US2 | It adds to `signIn` |
| US3 | US1 and US2 | It uses the verification email, and sends visitors to login |
| US4 | US2 and US5 | Links from the login page, and clears the lock |
| US6 | US2 and US3 | Changes login, and resends an email |
| US7 | Phase 2; US2 to log in | |

### Shared files

`src/server/services/auth.ts`, `src/actions/auth.ts`, `src/lib/schemas/auth.ts`, `src/server/repositories/users.ts` and the message files grow in most stories. Work on one story at a time unless you are ready to merge them.

---

## Parallel Opportunities

- **Phase 2**: T011, T012 and T013 can run beside T005 to T010. T019, T020 and T021 can run together.
- **Tests**: within each story, the tasks that write tests can run together.
- **US1**: T026 and T027 can run together.
- **US7**: can run beside any story after US2.
- **Polish**: T070 to T073 can run together.

### Example: User Story 1

```text
T023 tests/db/register.test.ts
T024 tests/unit/register-action.test.ts
T025 tests/e2e/register.spec.ts
then
T026 src/server/email/templates/verify-email.ts
T027 src/server/repositories/users.ts
```

---

## Implementation Strategy

1. **Settle the unknowns**: Phase 1, then T005 to T010. This is where the design could still change.
2. **MVP**: finish Phase 2 and User Story 1, then validate it alone.
3. **First releasable version**: add User Stories 2 and 5 together.
4. **Complete the accounts**: User Stories 3 and 4, then 6 and 7.
5. **Finish**: Phase 10, then one pull request for the phase.
