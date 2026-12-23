# T600 — Email: SMTP via Nodemailer

| Field | Value |
|-------|-------|
| Status | Accepted |
| Date | 2026-12-23 |
| Deciders | Project owner |
| Supersedes | — |
| Related | T110, T300, T500, T700, P002, P006 |

## Context
The system sends verification and password-reset emails (P002-D4, P002-D5, through T500) and daily reminder emails (P006-D8–D10). Emails must be bilingual (T110-R7). This TDR answers T300-Q4.

## Decision
Send email with **Nodemailer over SMTP**. The SMTP server is configured by environment variables, so any provider can be used without code changes. Locally, emails go to **Mailpit**, a fake SMTP server with a web inbox, running in Docker Compose (T700).

## Rules
| ID | Rule |
|----|------|
| T600-R1 | All sending goes through one module, `src/server/email/send.ts`. Nothing else imports Nodemailer. |
| T600-R2 | SMTP settings come from environment variables: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`. They are never committed. |
| T600-R3 | Each email type is a template in `src/server/email/templates/`: `verify-email`, `reset-password`, `due-soon`, `overdue`. Each produces a subject, HTML and plain text in `en` and `ar`, using the T110 message catalogues. Arabic HTML uses `dir="rtl"`. |
| T600-R4 | Reminders are sent by the cron script (T300-R13). It records each sent reminder (loan, type, date) in the database, so a loan gets at most one email per day (P006-FR12) even if the script runs twice. |
| T600-R5 | A failed send is logged and never fails a Server Action the user is waiting for. For example, sign-up still succeeds if the verification email fails; the user can press Resend. |
| T600-R6 | Development and test environments point to Mailpit (`localhost:1025`), never to a real provider. |

## Alternatives considered
| Option | Why not chosen |
|--------|----------------|
| Resend API | Nice developer experience, but it ties code to one provider's API. SMTP keeps us provider-neutral and works on our own server (T700). |
| Provider SDK (SES, SendGrid) | Same lock-in concern. All of these also offer SMTP, so they stay available as SMTP providers. |

## Consequences
**Positive**
- We can switch providers by changing environment variables.
- Mailpit makes email flows testable locally without sending real mail.

**Negative / trade-offs**
- Delivery (SPF, DKIM, DMARC) depends on the chosen provider and domain DNS setup.
- No built-in delivery analytics.

## Open points
| ID | Point | Default until decided |
|----|-------|-----------------------|
| T600-Q1 | Which SMTP provider to use in production, and the sending domain | **Deferred until before go-live** (decided 2026-12-23). This **blocks go-live**. Development uses Mailpit. |

## Change history
| Date | Change |
|------|--------|
| 2026-12-23 | Created and accepted (resolves T300-Q4). |
