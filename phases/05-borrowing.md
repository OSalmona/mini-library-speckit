# Phase 05 — Borrowing

| Field | Value |
|-------|-------|
| Depends on | 04 |
| PRDs | [P005](../prds/P005-borrowing.md), [P004](../prds/P004-book-details.md) (eligibility), [P006](../prds/P006-returns-and-fines.md) (BR-02, fine so far) |
| TDRs | T210, T310, T400 |

## Goal
A verified member borrows an available copy within the rules, and sees their loans and due dates. The rules hold even under simultaneous requests.

## In scope
- **P004-FR03–FR07**: Borrow button, eligibility reasons in order, loan count, "You have this book".
- **P005-FR01–FR09**: confirm, re-check on the server, create the loan, My Loans (BR-01, BR-02, BR-04, BR-05, BR-09).
- **P006-FR05**: fine so far on overdue loans (BR-03).
- Table: `fine`, because BR-09 must read unpaid fines. Phase 06 adds the code that creates and settles them. Until then, tests insert fine rows directly.

## Not in this phase
- Recording returns, final fines, marking fines paid, My Fines: phase 06.
- Renewals, reservations and desk loans: out of scope for v1.

## Acceptance
P004-AC1–AC7, P005-AC1, AC2, AC3, AC5, AC6, AC7, P006-AC3, AC4, P002-AC5. P005-AC4 is completed in phase 06, because it needs a librarian to mark a fine paid.

## Planning notes
- This is the highest-risk phase. Follow the T1 design in `Engineering/database.md` §5.3 and the lock order in T210-R4.
- Required concurrency tests: two members and one last copy, one member sending two borrows, and a borrow racing a retire of the same copy (T210-R10).
- Pass "today" in as a Cairo date. Test around Cairo midnight.
- Put the eligibility rules in one place that both the book page and the borrow operation use.

## Prompts

```text
/speckit-specify Phase 05 Borrowing, from phases/05-borrowing.md, prds/P005-borrowing.md, prds/P004-book-details.md and prds/P006-returns-and-fines.md. Cover P004-FR03 to P004-FR07, all of P005, and P006-FR05: eligibility on the book page, borrowing, and My Loans. Inherit the acceptance criteria listed in the phase file and cite IDs. Exclude everything under "Not in this phase".
```

```text
/speckit-plan Follow phases/05-borrowing.md, T210, T310 and T400 in tdrs/, and Engineering/database.md (sections 3.3, 4, 5.1 and 5.3 T1) as fixed technical context.
```
