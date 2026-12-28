# Mini Library

A small library system: members register, search the catalogue, and borrow books (max 3 at a time, 14-day loans, 5 EGP/day late fine).

- **What we build:** [`prds/`](prds/README.md) — product requirements (P001…)
- **How we build it:** [`tdrs/`](tdrs/README.md) — technical decisions (T100…)

## Stack
Next.js 16 (App Router, Server Actions) · PostgreSQL · Prisma · Better Auth · Tailwind CSS + shadcn/ui · next-intl (Arabic / English) — see the TDRs for the reasons and rules.

## Getting started

You need Node.js 26 (see `.nvmrc`), pnpm 12, Docker with Compose, and internet access for the first build, which downloads the fonts.

```bash
nvm use                  # Node version from .nvmrc
pnpm install             # also generates the Prisma Client
cp .env.example .env     # local settings; fill in BETTER_AUTH_SECRET
pnpm services:up         # starts PostgreSQL and Mailpit, and waits until they are ready
pnpm db:migrate          # creates the database structure
pnpm db:seed             # creates the first librarian from LIBRARIAN_* in .env
pnpm dev                 # http://localhost:3000
```

The app opens in Arabic. Every email it sends arrives in the local inbox at http://localhost:8025. To stop the services, run `docker compose stop`.

Create `BETTER_AUTH_SECRET` with `openssl rand -base64 32`. `pnpm db:seed` is optional, and safe to run again: it changes nothing once there is a librarian.

Librarians manage books at `/ar/manage/books` (or `/en/…`). `pnpm db:seed:sample` adds sample books for development, after the librarian exists. It refuses to run in production.

People register at `/ar/register` and log in at `/ar/login` (or `/en/…`). A session ends after 30 minutes without activity.

If the app exits at startup, a setting in `.env` is missing or malformed. The message names it.

## Scripts

| Script | Does |
|--------|------|
| `pnpm dev` | Start the dev server (Turbopack) |
| `pnpm build` | Production build (standalone output, T100-R9) |
| `pnpm start` | Run the production build |
| `pnpm lint` | ESLint, including the layer and right-to-left rules |
| `pnpm typecheck` | Generate route types and run TypeScript |
| `pnpm test:unit` | Unit, message and lint-rule tests; needs no services |
| `pnpm test:db` | Database and email tests; needs the services |
| `pnpm test:e2e` | End-to-end tests in Chromium, Firefox and WebKit; needs the services |
| `pnpm services:up` | Start PostgreSQL and Mailpit |
| `pnpm db:migrate` | Apply migrations, or create one after a schema change |
| `pnpm db:seed` | Create the first librarian account |
| `pnpm db:seed:sample` | Add sample books, for development only |

Before the first end-to-end run, install the browsers with `pnpm exec playwright install --with-deps`.

`pnpm test:db` **erases** the database named in `.env.test`. It refuses to run unless that name ends in `_test`.

Every pull request runs the same checks in GitHub Actions.
