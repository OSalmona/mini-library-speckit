# T700 — Deployment: Docker Compose on Our Own Server

| Field | Value |
|-------|-------|
| Status | Accepted |
| Date | 2026-12-23 |
| Deciders | Project owner |
| Supersedes | — |
| Related | T100, T200, T300, T600 |

## Context
We need to run the Next.js app (T100), PostgreSQL (T200), the daily reminder job (T300-R13), and daily backups (T200-R11). This TDR answers T100-Q3 and T200-Q2.

## Decision
Production runs on **our own Linux server (VPS)** with **Docker Compose**. Local development uses Docker Compose for the supporting services and runs the app with `pnpm dev`.

## Services
| Service | Image / build | Purpose | Prod | Local |
|---------|---------------|---------|------|-------|
| `app` | Built from `Dockerfile` (Next.js standalone output, T100-R9) | The web app | ✓ | — (run `pnpm dev`) |
| `db` | `postgres:<latest stable major>` (T200-R9) | Database, with a named volume | ✓ | ✓ |
| `cron` | Same image as `app` | Runs `scripts/send-reminders.ts` daily at **09:00 Africa/Cairo** (P006-D9) | ✓ | optional |
| `backup` | Postgres image + cron | Daily `pg_dump`, kept for 7 days, copied off the server (T200-R11) | ✓ | — |
| `proxy` | Caddy | HTTPS with automatic certificates; forwards traffic to `app` | ✓ | — |
| `mailpit` | `axllent/mailpit` | Fake SMTP server and web inbox (T600-R6) | — | ✓ |

## Rules
| ID | Rule |
|----|------|
| T700-R1 | `docker-compose.yml` is for local development (db, mailpit). `docker-compose.prod.yml` defines the production stack. Both are committed. |
| T700-R2 | The app image is a multi-stage build using pnpm (T100-R8). It runs `prisma generate` at build time and runs as a non-root user. |
| T700-R3 | Each release runs `prisma migrate deploy` **before** the new `app` container starts (T400-R2). If a migration fails, the release stops. |
| T700-R4 | Secrets (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `SMTP_*`) come from an `.env` file on the server, readable only by the deploy user. They are never in the image or in git. An `.env.example` lists every variable. |
| T700-R5 | The `cron` and `backup` containers set `TZ=Africa/Cairo`, so schedules run in Cairo time. Postgres itself stores UTC (T200-R5). |
| T700-R6 | The database port is never exposed to the internet. Only `proxy` publishes ports 80 and 443. |
| T700-R7 | The app logs to stdout and the logs are collected by Docker. National ID, phone, passwords and tokens are never logged (P002 security requirements). |
| T700-R8 | **CI/CD uses GitHub Actions.** Every pull request runs lint, typecheck, and tests against a Postgres service container. A merge to `main` builds the app image, pushes it to GitHub Container Registry (GHCR), and deploys over SSH: pull the image, run `prisma migrate deploy` (T700-R3), then restart `app` and `cron`. |
| T700-R9 | The SSH key, server host and `.env` contents are stored as GitHub Actions secrets or on the server, never in the repository. Production deploys use a GitHub `production` environment that can require approval. |

## Alternatives considered
| Option | Why not chosen |
|--------|----------------|
| Vercel + Neon | Less to operate, but there is per-use cost, the scheduled job runs on another platform's terms, and the data lives with third parties. |
| Vercel + Supabase | Same trade-offs. |
| Kubernetes | Far more than one small library needs. |

## Consequences
**Positive**
- We fully control the data (which includes National IDs), the cost, and cron timing.
- The same containers run locally and in production.

**Negative / trade-offs**
- We run the server ourselves: OS updates, monitoring, disk space and backup checks.
- A single server is a single point of failure. That's acceptable for v1, and backups keep the data safe.

## Open points
| ID | Point | Resolution |
|----|-------|-----------|
| T700-Q1 | VPS provider and server size | **Deferred until before go-live** (decided 2026-12-23). Planned size: 2 vCPU / 4 GB. **Blocks go-live.** |
| T700-Q2 | Off-site backup destination | **Deferred until before go-live** (decided 2026-12-23). **Blocks go-live**, because T200-R11 requires off-server copies. |
| T700-Q3 | CI/CD | GitHub Actions + SSH deploy → T700-R8, R9 |

## Change history
| Date | Change |
|------|--------|
| 2026-12-23 | Created and accepted (resolves T100-Q3 and T200-Q2). |
| 2026-12-23 | T700-Q3 resolved: GitHub Actions + GHCR + SSH deploy (R8, R9). Q1 and Q2 deferred until before go-live. |
