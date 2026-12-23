# P004 — Book Details & Borrow Eligibility

| Field | Value |
|-------|-------|
| Status | Draft |
| Version | 0.3 |
| Last updated | 2026-12-23 |
| Owner | Product owner — Mini Library |
| Depends on | P002, P003, P005, P006, P007 |

## Summary
This PRD owns the decision of **when a book is shown as borrowable** to a person. Anyone can open a book page and see its details and available copies. The **Borrow** action is enabled only when the book has a copy available and the member meets every borrowing condition. P005 owns the borrow action itself.

## Decisions
| ID | Decision | Source |
|----|----------|--------|
| P004-D1 | Anyone can view a book's details (P002-D3). | Product brief and product owner (2026-12-23) |
| P004-D2 | A book is borrowable only if it has available copies (BR-04). | Product brief |
| P004-D3 | Borrowing is offered only to a logged-in, verified member who is under the 3-book limit and has **no overdue books and no unpaid fines** (BR-01, BR-09). | Product brief and product owner (2026-12-23) |
| P004-D4 | No "expected back" date is shown for unavailable books. | Product owner (2026-12-23) |
| P004-D5 | Members see copy **counts**, not individual copy IDs. | Product owner (2026-12-23) |

## Business rules

### BR-04 — Borrow only available copies
A book can be borrowed only if it has **at least one available copy**: a copy that is not on an active loan and is not retired (P007).

## User stories
| ID | As a… | I want to… | So that… |
|----|-------|------------|----------|
| P004-US1 | Visitor or member | see full details of a book | I can decide if I want it |
| P004-US2 | Visitor or member | see how many copies are available | I know if it can be borrowed now |
| P004-US3 | Member | understand why I can't borrow | I know what to do next |

## Functional requirements
| ID | Requirement |
|----|-------------|
| P004-FR01 | The page shows all catalogue fields for the book (P007). |
| P004-FR02 | The page shows **available / total copies**, for example "2 of 3 copies available". |
| P004-FR03 | The **Borrow** button is enabled only when every eligibility condition below is met. |
| P004-FR04 | When Borrow is disabled, the page shows the reason from the table below. If several apply, it shows the first one in table order. |
| P004-FR05 | For a logged-in member, the page shows their loan count, for example "You have 2 of 3 books borrowed." |
| P004-FR06 | If the member already has a copy of this book, the page shows "You have this book — due {date}". They may still borrow another copy (P005-D3). |
| P004-FR07 | This page only informs the user. P005 checks every condition again when the member borrows. |

### Eligibility conditions (checked in this order)
| # | Condition | Rule | Message when not met |
|---|-----------|------|----------------------|
| 1 | User is logged in | BR-05 (P002) | "Log in to borrow" (links to login and returns to this page) |
| 2 | Email is verified | BR-05 (P002) | "Verify your email to borrow books." with a **Resend email** action |
| 3 | Book has at least 1 available copy | BR-04 | "No copies available right now." |
| 4 | Member has no overdue books | BR-09 (P005) | "Return your overdue book(s) before borrowing again." |
| 5 | Member has no unpaid fines | BR-09 (P005) | "Pay your outstanding fines ({amount} EGP) at the library desk before borrowing." |
| 6 | Member has fewer than 3 active loans | BR-01 (P005) | "You've reached the limit of 3 borrowed books. Return a book to borrow this one." |

## Acceptance criteria
- **P004-AC1** — **Given** a book with 2 of 3 copies available and I'm a verified member with 1 active loan, no overdue books and no fines, **then** Borrow is enabled.
- **P004-AC2** — **Given** I'm not logged in, **then** I see the details and "Log in to borrow".
- **P004-AC3** — **Given** a book with 0 available copies, **then** Borrow is disabled with "No copies available right now."
- **P004-AC4** — **Given** I have 1 overdue book, **then** Borrow is disabled with the overdue message, even with fewer than 3 loans.
- **P004-AC5** — **Given** I have an unpaid fine of 15 EGP, **then** Borrow is disabled with "Pay your outstanding fines (15 EGP)…".
- **P004-AC6** — **Given** I have 3 active loans, **then** Borrow is disabled with the limit message.
- **P004-AC7** — **Given** a book whose copies are all retired, **then** the page shows "No copies available right now."

## Assumptions
None open.

## Open questions
None open.

## Out of scope (v1)
- Reserving or holding an unavailable book, showing shelf location, showing when a copy is expected back.

## Change history
| Version | Date | Change |
|---------|------|--------|
| 0.1 | 2026-12-23 | Created. |
| 0.2 | 2026-12-23 | Renumbered to P004; owns BR-04. |
| 0.3 | 2026-12-23 | Product owner decisions: public view, block on overdue books or unpaid fines, same book allowed, no expected-back date. Eligibility table rebuilt (6 conditions). |
