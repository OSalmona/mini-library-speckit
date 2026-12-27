# Phase 07 — Email Reminders

| Field | Value |
|-------|-------|
| Depends on | 05 |
| PRD | [P006](../prds/P006-returns-and-fines.md), reminders |
| TDRs | T300-R13, T600, T700 (cron) |

## Goal
Members get an email 2 days before a book is due and on every day it is overdue, in their own language.

## In scope
- **P006-FR10–FR13**: due-soon and overdue emails, once per loan per day, verified addresses only, stopping on return.
- `scripts/send-reminders.ts`, which can be run by hand locally.
- Table: `loan_reminder`.

## Not in this phase
- Running the script at 09:00 Cairo time in production (P006-D9): the `cron` container is set up in phase 10.

## Acceptance
P006-AC7. Also: running the script twice on one day sends each email once, and one failed send doesn't stop the others.

## Planning notes
- Claim, send, then mark as sent, with no email inside a transaction (`Engineering/database.md` T4).
- Decide what happens to a claim whose script crashed before sending: as designed, that reminder is skipped for the day.
- Let tests pass in the date.

## Prompts

```text
/speckit-specify Phase 07 Email Reminders, from phases/07-email-reminders.md and prds/P006-returns-and-fines.md. Cover P006-FR10 to P006-FR13: daily due-soon and overdue emails in the member's language. Inherit the acceptance criteria listed in the phase file and cite IDs. Exclude everything under "Not in this phase".
```

```text
/speckit-plan Follow phases/07-email-reminders.md, T300, T310, T600 and T700 in tdrs/, and Engineering/database.md (section 5.3 T4) as fixed technical context.
```
