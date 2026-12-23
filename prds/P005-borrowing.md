# P005 — Borrowing & Loan Limit

| Field | Value |
|-------|-------|
| Status | Draft |
| Version | 0.3 |
| Last updated | 2026-12-23 |
| Owner | Product owner — Mini Library |
| Depends on | P002, P004, P006 |

## Summary
This PRD owns the decision of **how a loan is created and who may borrow**. A member may hold at most **3 unreturned books**. A member who has an overdue book or an unpaid fine can't borrow at all. The loan starts as soon as the member confirms online.

## Decisions
| ID | Decision | Source |
|----|----------|--------|
| P005-D1 | A member can hold **at most 3** books that haven't been returned (BR-01). | Product brief ("max 3 books per user") |
| P005-D2 | The limit counts books **not yet returned**, so overdue books count toward it. | Product brief ("without return it to library") |
| P005-D3 | A member **may** borrow more than one copy of the same book, within the limit of 3. (The earlier BR-06 is retired.) | Product owner (2026-12-23) |
| P005-D4 | A member with **any overdue book** or **any unpaid fine** can't borrow (BR-09). | Product owner (2026-12-23) |
| P005-D5 | The loan, and its 14 days, **start when the member confirms online**. The member collects the copy at the desk, and an uncollected loan is never cancelled automatically. | Product owner (2026-12-23) |
| P005-D6 | v1 has **no renewals** and **no loans that a librarian creates at the desk**. | Product owner (2026-12-23) |

## Business rules

### BR-01 — Maximum active loans
A member may hold **at most 3 active loans** at any time.
- A loan stays active until its copy is returned, so **overdue loans count**.
- Returning a book frees a slot straight away.
- The limit is configurable: `MAX_ACTIVE_LOANS = 3`.

### BR-06 — *(Retired 2026-12-23)*
This rule was "one copy of the same book per member". It is retired by P005-D3. The ID is not reused.

### BR-09 — No borrowing while in arrears
A member can't borrow while they have:
- **any overdue loan** (an active loan past its due date), or
- **any unpaid fine** (P006), whatever the amount.

The block lifts automatically once every overdue book is returned and every fine is marked paid.

## User stories
| ID | As a… | I want to… | So that… |
|----|-------|------------|----------|
| P005-US1 | Member | borrow an available book | I can read it at home |
| P005-US2 | Member | see my current loans and due dates | I know when to return them |
| P005-US3 | Library | stop members holding more than 3 books | books circulate fairly |
| P005-US4 | Library | stop members who are late or owe fines from borrowing | members return books and pay fines |

## Functional requirements
| ID | Requirement |
|----|-------------|
| P005-FR01 | A member borrows from the book page (P004) by pressing **Borrow** and confirming. |
| P005-FR02 | At borrow time, the server checks every eligibility condition in P004 again. It never trusts the UI. |
| P005-FR03 | The borrow is rejected if the member is not verified (BR-05), has an overdue loan or an unpaid fine (BR-09), or already has 3 active loans (BR-01). Each case shows the message from P004. |
| P005-FR04 | If no copy is available at confirmation (someone else just took the last one), the borrow is rejected with "Sorry, the last copy was just borrowed." |
| P005-FR05 | On success, a **loan** is created with: the member, the assigned copy, borrow date = today, due date = today + 14 days (BR-02, P006), and status `ACTIVE`. |
| P005-FR06 | The system picks the copy. That copy becomes unavailable, and the book's available count drops by 1 straight away. |
| P005-FR07 | The confirmation shows the title, the **due date**, "Collect your book at the library desk", and "Late returns are fined 5 EGP per day." |
| P005-FR08 | A **My Loans** page lists active loans with: title, copy ID (for the desk), borrow date, due date, days remaining or days overdue, and the fine so far if overdue (P006). |
| P005-FR09 | Borrowing is atomic: the checks, copy assignment and loan creation either all succeed or all fail. Simultaneous requests can never break BR-01 or give the same copy to two loans. |

## Loan lifecycle
```
           borrow (P005)             return on/before due date (P006)
  (none) ─────────────► ACTIVE ───────────────────────────────────► RETURNED (fine 0)
                          │
                          │ due date passes
                          ▼
                       OVERDUE ──────── return (P006) ────────────► RETURNED (fine > 0, UNPAID)
```
`OVERDUE` can be worked out (ACTIVE and today is after the due date) instead of being stored.

## Acceptance criteria
- **P005-AC1** — **Given** I'm verified, have 0–2 active loans, nothing overdue and no unpaid fines, and the book has an available copy, **when** I borrow, **then** a loan is created with due date = today + 14 days.
- **P005-AC2** — **Given** I have 3 active loans, **when** I try to borrow (even with a direct API call), **then** it's rejected and no loan is created.
- **P005-AC3** — **Given** I have 1 active loan that is overdue, **when** I try to borrow, **then** it's rejected with the overdue message.
- **P005-AC4** — **Given** I returned all books but have a 5 EGP unpaid fine, **when** I try to borrow, **then** it's rejected; **after** a librarian marks it paid, borrowing succeeds.
- **P005-AC5** — **Given** I already have one copy of "Clean Code" and 1 other loan, **when** I borrow a second copy of "Clean Code", **then** it succeeds.
- **P005-AC6** — **Given** one copy is left and two members confirm at the same moment, **then** exactly one succeeds and the other sees "Sorry, the last copy was just borrowed."
- **P005-AC7** — **Given** I have 2 loans and send two borrow requests at the same moment, **then** exactly one succeeds.

## Assumptions
None open.

## Open questions
None open.

## Out of scope (v1)
- Reservations and holds, renewals, desk loans that a librarian creates, cancelling uncollected loans.

## Change history
| Version | Date | Change |
|---------|------|--------|
| 0.1 | 2026-12-23 | Created. |
| 0.2 | 2026-12-23 | Renumbered to P005; owns BR-01 and BR-06. |
| 0.3 | 2026-12-23 | Product owner decisions: same book allowed (BR-06 retired), block on overdue books or unpaid fines (BR-09 added), loan starts online with no expiry, no renewals or desk loans. |
