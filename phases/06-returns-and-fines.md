# Phase 06 — Returns and Fines

| Field | Value |
|-------|-------|
| Depends on | 05 |
| PRD | [P006](../prds/P006-returns-and-fines.md), returns and fines |
| TDRs | T210, T310, T110-R6 |

## Goal
A librarian records returns and fine payments at the desk, and members see what they owe. This completes the core loop.

## In scope
- **P006-FR01–FR04**: record a return by copy ID or from a member's loans; store the late fine (BR-03).
- **P006-FR06–FR09**: total outstanding, My Fines, mark a fine paid, EGP formatting.
- Paying the last fine lifts the borrowing block (BR-09).

## Not in this phase
- Reminder emails (P006-FR10–FR13): phase 07.
- Online payment, waivers, lost-book fees: out of scope for v1.

## Acceptance
P006-AC1, AC2, AC5, AC6, and P005-AC4.

## Questions to settle first
- How does a librarian find a member? Phase 09 reuses the answer.

## Planning notes
- Closing the loan and creating its fine is one transaction. Marking a fine paid is one conditional update (T210-R5).
- Test every row of the BR-03 table, a double return, and a double payment.
- Refresh availability after a return, not only after a borrow (T300-R8).
- Database design: `Engineering/database.md` T2 and T3.

## Prompts

```text
/speckit-specify Phase 06 Returns and Fines, from phases/06-returns-and-fines.md and prds/P006-returns-and-fines.md. Cover P006-FR01 to P006-FR04 and P006-FR06 to P006-FR09: librarians record returns and mark fines paid, and members see their fines. Inherit the acceptance criteria listed in the phase file and cite IDs. Exclude everything under "Not in this phase".
```

```text
/speckit-plan Follow phases/06-returns-and-fines.md, T210, T310 and T110 in tdrs/, and Engineering/database.md (sections 3.3 and 5.3 T2-T3) as fixed technical context.
```
