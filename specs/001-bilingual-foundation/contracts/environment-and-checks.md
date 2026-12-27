# Contract: Settings, Scripts and Checks

## Settings

`src/server/env.ts` validates these once at startup. `.env.example` lists the same names.

| Name | Required | Rule | Local value |
|------|----------|------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL address | Local `mini_library` database |
| `SMTP_HOST` | Yes | Outside production: `localhost` or `127.0.0.1` only (T600-R6) | `localhost` |
| `SMTP_PORT` | Yes | 1-65535 | `1025` |
| `SMTP_USER`, `SMTP_PASS` | No | Both or neither | Empty |
| `SMTP_FROM` | Yes | Sender address | `Mini Library <no-reply@localhost>` |

- If a setting is missing or malformed, the app exits with an error that names every bad setting and never prints values.
- Application code reads `env`, not `process.env`. Only config files outside `src/` and Next.js's own `NODE_ENV` are exempt.

## Local services

| Service | Image | Address (this computer only) |
|---------|-------|------------------------------|
| `db` | `postgres:18` | `127.0.0.1:5432` |
| `mailpit` | `axllent/mailpit:v1.35` | `127.0.0.1:1025` for mail, `127.0.0.1:8025` for the inbox |

## Scripts

| Script | Does |
|--------|------|
| `pnpm services:up` | Starts the local services and waits until they are healthy |
| `pnpm db:migrate` | Applies and creates migrations in development |
| `pnpm lint` | ESLint, including layer and style rules |
| `pnpm typecheck` | Generates route types, then runs TypeScript |
| `pnpm test:unit` | Unit, message and lint-fixture tests; needs no services |
| `pnpm test:db` | Database and email tests; needs the local services |
| `pnpm test:e2e` | Playwright against a production build with `E2E=1` |

## What must fail

| Violation | Caught by |
|-----------|-----------|
| A key in one catalogue only, or an empty message | `test:unit` |
| A key used in code but not defined | `typecheck` |
| A bare `{x, number}` or `#` in `ar.json` | `test:unit` |
| An import the table in `Engineering/architecture.md` §4 forbids | `lint` |
| Nodemailer imported outside `send.ts`, or Prisma Client outside its allowed files | `lint` |
| A physical utility, such as `ml-2`, `sm:-mr-4`, `left-0` or `text-right` | `lint` |

## Pull request jobs

| Job | Runs | Services |
|-----|------|----------|
| `static` | `lint`, `typecheck`, `test:unit` | None |
| `database` | Migrations, `test:db` | PostgreSQL 18, Mailpit |
| `e2e` (one per engine) | Build with `E2E=1`, `test:e2e` | PostgreSQL 18, Mailpit |

All jobs must pass before a merge. Requiring them is a GitHub branch setting that the project owner turns on.
