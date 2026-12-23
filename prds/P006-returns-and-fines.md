# P006 — Returns, Late Fines & Reminders

| Field | Value |
|-------|-------|
| Status | Draft |
| Version | 0.3 |
| Last updated | 2026-12-23 |
| Owner | Product owner — Mini Library |
| Depends on | P001, P005 |

## Summary
This PRD owns the decision of **when a book must come back and what happens if it's late**. Every loan is due **14 days** after borrowing, and each day after that costs **5 EGP**, with no cap. Librarians record returns and fine payments at the desk, and members get email reminders.

## Decisions
| ID | Decision | Source |
|----|----------|--------|
| P006-D1 | A book must be returned within **14 days** (BR-02). | Product brief |
| P006-D2 | Each day after the 14 days costs **5 EGP** (BR-03). | Product brief |
| P006-D3 | There is **no maximum** fine. | Product owner (2026-12-23) |
| P006-D4 | Fines are **paid in person**: a librarian marks them paid. There is no online payment. | Product owner (2026-12-23) |
| P006-D5 | Days are **calendar days**, so weekends and holidays count. Days are counted in **Africa/Cairo** time. | Product owner (2026-12-23) |
| P006-D6 | Returns are recorded by a **librarian**, not by the member. | Product owner (2026-12-23, P001-D4) |
| P006-D7 | v1 has **no fees for lost or damaged books** and **no fine waivers**. | Product owner (2026-12-23) |
| P006-D8 | Members get **email reminders**: 2 days before the due date, and on every day a book is overdue. | Product owner (2026-12-23, P001-D7) |

## Business rules

### BR-02 — Loan period
**Due date = borrow date + 14 calendar days** (configurable: `LOAN_PERIOD_DAYS = 14`).
For example, a book borrowed on 1 March is due on 15 March. Returning it on or before the due date is on time.

### BR-03 — Late return fine
```
late_days = max(0, return_date − due_date)   // whole calendar days, Africa/Cairo
fine      = late_days × 5 EGP                 // FINE_PER_DAY = 5, configurable; no cap
```
- Each late loan gets its own fine.
- While a book is still out and overdue, the member sees the fine **built up so far**.
- The fine becomes final, with status `UNPAID`, when the book is returned.

| Borrowed | Due | Returned | Late days | Fine |
|----------|-----|----------|-----------|------|
| 1 Jan | 15 Jan | 14 Jan | 0 | 0 EGP |
| 1 Jan | 15 Jan | 15 Jan | 0 | 0 EGP |
| 1 Jan | 15 Jan | 16 Jan | 1 | 5 EGP |
| 1 Jan | 15 Jan | 22 Jan | 7 | 35 EGP |
| 1 Jan | 15 Jan | 14 Feb | 30 | 150 EGP |

## User stories
| ID | As a… | I want to… | So that… |
|----|-------|------------|----------|
| P006-US1 | Librarian | record that a copy was returned | it becomes available again |
| P006-US2 | Librarian | mark a fine as paid | the member can borrow again |
| P006-US3 | Member | be reminded before a book is due | I avoid fines |
| P006-US4 | Member | see my current and past fines | I know what I owe |

## Functional requirements

### Returns
| ID | Requirement |
|----|-------------|
| P006-FR01 | A librarian records a return by entering the copy ID or picking the loan from a member's list. |
| P006-FR02 | On return, the loan gets return date = today and status `RETURNED`. The copy becomes available, and the member's active-loan count drops by 1. |
| P006-FR03 | If the return is late, the fine (BR-03) is worked out and stored with status `UNPAID`. The librarian sees the amount straight away so they can collect it. |
| P006-FR04 | A loan can't be returned twice. |

### Fines
| ID | Requirement |
|----|-------------|
| P006-FR05 | For overdue loans still out, show the **fine so far** = days overdue as of today × 5 EGP. |
| P006-FR06 | Members see a **total outstanding fines** figure. |
| P006-FR07 | **My Fines** lists each fine with: title, due date, return date, late days, amount, and status (`UNPAID` / `PAID`). |
| P006-FR08 | A librarian can mark a fine **paid**. The system records who marked it and when. Marking the last unpaid fine lifts the borrowing block (BR-09, P005). |
| P006-FR09 | Amounts show as "25 EGP" (or "25 ج.م" in Arabic) and are stored as whole numbers, never as floating-point values. |

### Email reminders
| ID | Requirement |
|----|-------------|
| P006-FR10 | **2 days before the due date**, email the member: title, due date, and "Late returns are fined 5 EGP per day." |
| P006-FR11 | **On each day a loan is overdue**, email the member: title, days overdue, and fine so far. |
| P006-FR12 | Reminders go to verified emails only, in the member's chosen language (P001-FR01). They are sent once per loan per day, at 09:00 Cairo time (P006-A1). |
| P006-FR13 | Reminders stop as soon as the loan is returned. |

## Acceptance criteria
- **P006-AC1** — **Given** a loan due 15 Jan, **when** it's returned on 15 Jan, **then** no fine is created.
- **P006-AC2** — **Given** a loan due 15 Jan, **when** it's returned on 18 Jan, **then** a 15 EGP `UNPAID` fine (3 × 5) is recorded.
- **P006-AC3** — **Given** a loan due 15 Jan still not returned on 20 Jan, **then** My Loans shows "5 days overdue — 25 EGP so far".
- **P006-AC4** — **Given** a loan still out for 100 days past its due date, **then** the fine so far is 500 EGP (no cap).
- **P006-AC5** — **Given** two unpaid fines of 10 and 20 EGP, **then** the total outstanding is 30 EGP.
- **P006-AC6** — **Given** a librarian marks a 15 EGP fine paid, **then** it shows `PAID`, the total drops by 15 EGP, and if it was the last unpaid fine (and nothing is overdue) the member can borrow again.
- **P006-AC7** — **Given** a loan due 15 Jan, **then** a reminder email is sent on 13 Jan, and overdue emails on 16 Jan, 17 Jan and every day after until the book is returned.

## Assumptions
These are new assumptions that follow from the decisions above. Confirm them or replace them.

| ID | Assumption | Rationale |
|----|-----------|-----------|
| P006-A1 | Reminder emails are sent once a day at 09:00 Cairo time. | Predictable timing; avoids night-time emails. |

## Open questions
| ID | Question | Options | Default until answered |
|----|----------|---------|------------------------|
| P006-Q1 | Daily overdue emails could feel like spam on long overdue loans. Should they slow down after some time? | Every day, no limit · Daily for 7 days, then weekly | Every day, no limit (as decided) |

## Out of scope (v1)
- Online payment, waivers or discounts, fees for lost or damaged books, SMS reminders.

## Change history
| Version | Date | Change |
|---------|------|--------|
| 0.1 | 2026-12-23 | Created. |
| 0.2 | 2026-12-23 | Renumbered to P006; owns BR-02 and BR-03. |
| 0.3 | 2026-12-23 | Product owner decisions: no cap, pay in person, calendar days in Cairo time, librarian records returns, no lost-book fee or waiver, email reminders. Reminders section added. |
