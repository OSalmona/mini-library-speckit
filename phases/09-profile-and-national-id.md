# Phase 09 — Profile and National ID

| Field | Value |
|-------|-------|
| Depends on | 05 (uses the member lookup from 06 if that is done) |
| PRD | [P002](../prds/P002-authentication.md), profile |
| TDRs | T500, T510, T310 |

## Goal
Members keep their contact details up to date, and librarians can correct a wrong National ID with a record of who did it.

## In scope
- **P002-FR20**: change phone (BR-11).
- **P002-FR21**: change email, which must be verified again before borrowing (BR-05, BR-07).
- **P002-FR22**: librarian corrects a National ID, with an audit record (BR-10).
- Table: `national_id_change`.

## Not in this phase
- Deleting accounts, and members changing their own National ID.

## Acceptance
P002-AC10. Also: a member can't change a National ID even with a direct request, and the audit record is saved with the change or not at all.

## Questions to settle first
- How does a librarian find a member? Skip this if phase 06 settled it.

## Planning notes
- Better Auth's own email-change flow may keep the old address until the new one is confirmed. P002-FR21 and `Engineering/database.md` T12 switch straight away and mark it unverified. Check this early.
- Changing email sends a verification email, so apply the resend-verification rate limit.
- A verification link sent to the old address must not verify the new one.
- The audit record must not contain the National ID values.
- Database design: `Engineering/database.md` T12 and T13.

## Prompts

```text
/speckit-specify Phase 09 Profile and National ID, from phases/09-profile-and-national-id.md and prds/P002-authentication.md. Cover P002-FR20 to P002-FR22: members change their phone and email, and librarians correct a National ID with an audit record. Inherit the acceptance criteria listed in the phase file and cite IDs. Exclude everything under "Not in this phase".
```

```text
/speckit-plan Follow phases/09-profile-and-national-id.md, T500, T510 and T310 in tdrs/, and Engineering/database.md (sections 3.1 and 5.5 T12-T13) as fixed technical context.
```
