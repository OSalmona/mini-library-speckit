# Mini Library — Product Requirements (PRDs)

This folder is the **single source of truth** for product requirements of the Mini Library system.
Every scope, behavior, or business-rule decision must be traceable to a PRD here.
If code, specs (`specs/`), or plans disagree with a PRD, **the PRD wins** until it is formally updated.

## PRD register

| ID | PRD | Decision it owns | Status |
|----|-----|------------------|--------|
| P001 | [Product Overview](P001-product-overview.md) | Scope, roles, platform (web, 1 branch), languages (EN + AR) | Draft |
| P002 | [Authentication — Register & Login](P002-authentication.md) | Public browsing; verified login needed to borrow; National ID | Draft |
| P003 | [Catalogue Search](P003-catalogue-search.md) | How anyone finds books and sees availability | Draft |
| P004 | [Book Details & Borrow Eligibility](P004-book-details.md) | When a book is shown as borrowable to a person | Draft |
| P005 | [Borrowing & Loan Limit](P005-borrowing.md) | Max **3** active loans; no borrowing while overdue or owing fines | Draft |
| P006 | [Returns, Late Fines & Reminders](P006-returns-and-fines.md) | **14-day** loan period; **5 EGP/day** late fine; email reminders | Draft |
| P007 | [Catalogue Management](P007-catalogue-management.md) | Librarians add books by hand, CSV, or ISBN auto-fill | Draft |

## Still open
Nothing is open. Every assumption and question has a product-owner decision (2026-12-23). New items go in the PRD they belong to and are listed here.

## Business rules index

Business rules have **global IDs** (`BR-xx`) so they can be referenced anywhere, but each rule is **defined in exactly one PRD** (its owner). To change a rule, edit it in its owner PRD.

| Rule | Summary | Owner |
|------|---------|-------|
| BR-01 | Max **3** active (unreturned) loans per member | [P005](P005-borrowing.md#business-rules) |
| BR-02 | Due date = borrow date + **14** days | [P006](P006-returns-and-fines.md#business-rules) |
| BR-03 | Late fine = **5 EGP** × days after due date | [P006](P006-returns-and-fines.md#business-rules) |
| BR-04 | Only books with ≥ 1 available copy can be borrowed | [P004](P004-book-details.md#business-rules) |
| BR-05 | Browsing is public; borrowing needs login and a verified email | [P002](P002-authentication.md#business-rules) |
| ~~BR-06~~ | *Retired 2026-12-23*: same book twice is now allowed (P005-D3) | [P005](P005-borrowing.md#business-rules) |
| BR-07 | One account per unique email | [P002](P002-authentication.md#business-rules) |
| BR-08 | Every copy belongs to exactly one book; ISBN is unique per book | [P007](P007-catalogue-management.md#business-rules) |
| BR-09 | No borrowing while the member has any overdue book or unpaid fine | [P005](P005-borrowing.md#business-rules) |
| BR-10 | One account per unique 14-digit National ID | [P002](P002-authentication.md#business-rules) |
| BR-11 | One account per unique Egyptian mobile number | [P002](P002-authentication.md#business-rules) |

## Conventions

### Adding a new PRD
1. Take the next free number: `P008`, `P009`, … Numbers are **never reused**, even if a PRD is retired.
2. Name the file `P00N-short-kebab-name.md` and copy the structure from [`_TEMPLATE.md`](_TEMPLATE.md).
3. A PRD owns **one decision** (one feature area / one rule set). If it starts owning two, split it.
4. Add it to the register above (and any new BR to the rules index).

### IDs inside a PRD
All IDs are prefixed with the PRD number so they stay unique across the folder:

| Kind | Format | Example |
|------|--------|---------|
| Decision | `P00N-D<n>` | `P005-D1` |
| Functional requirement | `P00N-FR<nn>` | `P005-FR03` |
| Acceptance criterion | `P00N-AC<n>` | `P005-AC2` |
| Assumption | `P00N-A<n>` | `P006-A1` |
| Open question | `P00N-Q<n>` | `P006-Q2` |
| Business rule | `BR-<nn>` (global) | `BR-01` |

### Lifecycle
`Proposed` → `Draft` → `Approved` → (`Superseded by P0xx` | `Retired`).
When an open question is answered: move it to **Decisions** in the same PRD, update affected requirements, and add a line to that PRD's change history.

### Using PRDs with Spec Kit
Run `/speckit-specify` with one PRD as input (e.g. `P005-borrowing.md`). The spec inherits its requirements and acceptance criteria; the PRD's open questions are good input for `/speckit-clarify`.
