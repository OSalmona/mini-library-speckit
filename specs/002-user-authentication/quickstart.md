# Quickstart: Validate User Authentication

Run these after implementation. Details are in the [contracts](./contracts/) and the [data model](./data-model.md).

## Set up

Docker must be running. Copy the new settings from `.env.example` into `.env`, and fill in the `LIBRARIAN_*` values.

```bash
pnpm install
pnpm services:up
pnpm db:migrate
pnpm db:seed
pnpm dev
```

The app runs at http://localhost:3000 and the inbox at http://localhost:8025.

## Automated checks

```bash
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm test:db
pnpm test:e2e
```

`test:db` must cover every case in T510-R10, 20 simultaneous registrations (SC-003), and a reset that fails partway and changes nothing.

## Manual scenarios

Do each in Arabic and English.

| # | Do | Expect | Covers |
|---|----|--------|--------|
| 1 | Register, typing the phone and National ID in Arabic-Indic digits, then verify. Time both steps | Logged in, notice shown, email in the page's language; under 3 minutes to register and 1 minute to verify | US1, US6, SC-001 |
| 2 | Register again with the same email in capitals, phone and National ID | Three field errors; other values kept, passwords empty | US1 |
| 3 | Open the verification link without confirming, then confirm, then use it again | Nothing changes; verified; "no longer valid" | US3 |
| 4 | Log in with a wrong password, then with an unknown email | The same message | US2 |
| 5 | Fail 5 logins, then use the correct password | The same message | US5 |
| 6 | Reset that account's password and log in | Works straight away | P002-D17 |
| 7 | Log in on two browsers, then reset the password | Both are logged out | US4 |
| 8 | Request a reset for a known and an unknown email | The same message, in about the same time | FR-019 |
| 9 | Stay active for over 30 minutes, then idle for 30 | Still logged in; then logged out | FR-022 |
| 10 | Log in at `/en/login?returnTo=https://example.com` | English home page | FR-015 |
| 11 | Turn JavaScript off; register, log in and log out | All work | T300-R9 |
| 12 | Run `pnpm db:seed` again | Nothing changes | US7 |
| 13 | Read the app's output | Only the FR-035 events; no personal data or tokens | SC-008 |

## Before accepting the feature

- An Arabic reader has reviewed the new Arabic text and both emails.
- The forms have been used once in Safari 16.4 and in version 111 of Chrome, Edge and Firefox.
- Every new screen passes a keyboard check at 360 px and at desktop width.
