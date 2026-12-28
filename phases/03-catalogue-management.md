# Phase 03 — Catalogue Management

| Field | Value |
|-------|-------|
| Depends on | 02 |
| PRD | [P007](../prds/P007-catalogue-management.md), manual management only |
| TDRs | T200, T210, T310, T400 |

## Goal
A librarian adds, edits and retires books and copies by hand, so there is a catalogue to search.

## In scope
- **P007-FR01–FR04**: add a book, reject a duplicate ISBN, add copies, edit details (BR-08).
- **P007-FR05–FR06**: retire a copy or a book, but not while on loan.
- **P007-FR07**: librarians only.
- **P007-FR17**: restore a retired book.
- A librarian list of books, so they can find one to edit.
- Sample books in the seed (T400-R8).
- Tables: `book`, `category`, `book_category`, `copy`, `loan`.

The `loan` table arrives here, with its constraints, because the retire checks and derived availability read it. Phase 05 adds the code that creates loans. Until then, tests insert loan rows directly.

## Not in this phase
- Public search and book pages: phase 04.
- ISBN auto-fill and CSV import (P007-FR08–FR16): phase 08.

## Acceptance
P007-AC2, AC6, AC7, AC8. P007-AC1 is completed in phase 04, because it checks the search results.

## Questions to settle first
- ~~Is a cover image an uploaded file or a URL?~~ A web address → P007-D8.

## Planning notes
- Write `search_text` from the first insert, using `normaliseForSearch()` (T200-R10), so phase 04 needs no backfill.
- Convert ISBN-10 to ISBN-13 before storing.
- Database design: `Engineering/database.md` T5–T8.

## Prompts

```text
/speckit-specify Phase 03 Catalogue Management, from phases/03-catalogue-management.md and prds/P007-catalogue-management.md. Cover P007-FR01 to P007-FR07 and FR17: librarians add and edit books, add copies, and retire copies and books. Inherit the acceptance criteria listed in the phase file and cite IDs. Exclude everything under "Not in this phase".
```

```text
/speckit-plan Follow phases/03-catalogue-management.md, T200, T210, T310 and T400 in tdrs/, and Engineering/database.md (sections 3.2, 4 and 5.4) as fixed technical context.
```
