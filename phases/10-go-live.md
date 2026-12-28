# Phase 10 — Go-live

| Field | Value |
|-------|-------|
| Depends on | 01–09 |
| PRDs | [P001](../prds/P001-product-overview.md), non-functional requirements in [P002](../prds/P002-authentication.md) and [P003](../prds/P003-catalogue-search.md) |
| TDRs | T700, T200-R11, T600, T510-R7 |

## Goal
The system runs in production on our own server, deploys automatically, and can be restored from a backup.

## In scope
- `Dockerfile` and `docker-compose.prod.yml` with `app`, `db`, `cron`, `backup` and `proxy` (T700-R1–R7).
- Deployment from `main` with GitHub Actions; a failed migration stops the release (T700-R3, R8, R9).
- HTTPS, and a client IP header that callers can't forge (T510-R7).
- Reminders at 09:00 Cairo time (P006-D9).
- Daily backups kept for 7 days and copied off the server, with one tested restore (T200-R11).
- The production librarian account, without sample data.

## Not in this phase
- New product features.

## Questions to settle first
These block go-live:
- **T600-Q1**: SMTP provider and sending domain.
- **T700-Q1**: server provider and size.
- **T700-Q2**: off-site backup storage.

The container files can be built and tested before these are settled.

## Acceptance
- A merge to `main` reaches production, and a deliberately failing migration leaves the old version running.
- A restore from an off-site backup has been carried out and checked.
- Verification, reset and reminder emails reach a real inbox.
- Search still returns in under 1 second with 50,000 books on the production server.
- Only ports 80 and 443 are open for the app, and logs contain no National IDs, phone numbers, passwords or tokens.
- The full journey in P001 works in Arabic and English.

## Planning notes
- Daylight saving time applies in Cairo. Check that the 09:00 job follows it.
- Caddy must **replace** `X-Forwarded-For` with the caller's address, and the app's own port must not be public. Otherwise callers can escape the login limits (T510-R7).
- Access logs must not record query strings: verification and reset links hold a token there.
- Write a short runbook: deploy, roll back, restore, create a librarian.

## Prompts

```text
/speckit-specify Phase 10 Go-live, from phases/10-go-live.md. Deliver a production environment with automatic deployment, HTTPS, scheduled reminders, and daily off-site backups with a tested restore. Use the acceptance list in the phase file and cite PRD and TDR IDs. Exclude everything under "Not in this phase".
```

```text
/speckit-plan Follow phases/10-go-live.md and T700, T200, T510 and T600 in tdrs/ as fixed technical context.
```
