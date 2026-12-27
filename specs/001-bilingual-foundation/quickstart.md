# Quickstart: Validate the Bilingual Foundation

Run these after implementation. Details are in the [contracts](./contracts/).

## Prerequisites

- Node.js 26 and pnpm 12
- Docker running
- Internet access for the first build, which downloads the fonts

## Set up

```bash
nvm use
pnpm install
cp .env.example .env
pnpm services:up
pnpm db:migrate
pnpm exec playwright install
pnpm dev
```

**Expected**: the app runs at http://localhost:3000 and the email inbox at http://localhost:8025. SC-006 allows 15 minutes from a clean checkout to the running app.

## Automated checks

```bash
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm test:db
pnpm test:e2e
```

**Expected**: all pass, with the end-to-end tests running in Chromium, Firefox and WebKit.

## Manual scenarios

| # | Do | Expect | Covers |
|---|----|--------|--------|
| 1 | Open `/` in a private window with the browser set to English | `/ar`, in Arabic, right to left | SC-001 |
| 2 | Switch to English, close the browser, open `/` | `/en` | SC-002 |
| 3 | Remember Arabic, open an `/en` link, then `/` | The link opens in English, then `/ar` | FR-004 |
| 4 | Switch language on `/ar?x=1` | `/en?x=1` | FR-003 |
| 5 | Open `/fr/anything` and `/en/anything` | Not-found page in the remembered language, then in English | US3 |
| 6 | View every page at 360 px in both languages | No sideways scrolling, clipped or untranslated text | SC-003 |
| 7 | Use every page with the keyboard only | Focus is visible, the skip link works, the switcher works | SC-008 |
| 8 | Set the device to dark mode | The app stays light | FR-022 |
| 9 | Remove `SMTP_HOST` from `.env` and start the app | It exits, naming `SMTP_HOST` without printing values | FR-017 |
| 10 | Run `pnpm test:db`, then open the inbox | The test email is there | SC-007 |

## Before accepting the feature

- An Arabic reader has reviewed `messages/ar.json`.
- The app has been opened once in Safari 16.4 and in version 111 of Chrome, Edge and Firefox, on real or hosted browsers (FR-023).
