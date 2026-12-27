# Phase 04 — Search and Book Details

| Field | Value |
|-------|-------|
| Depends on | 03 |
| PRDs | [P003](../prds/P003-catalogue-search.md), [P004](../prds/P004-book-details.md) (display only) |
| TDRs | T200-R10, T110, T310-R9, T800-R4 |

## Goal
Anyone, without logging in, finds a book in Arabic or English and sees whether a copy is available.

## In scope
- **P003-FR01–FR12**: search, filters, sorting, paging, empty state (BR-04).
- **P004-FR01–FR02**: the book page with all catalogue fields and copy counts.
- **P001-FR04**: book data is shown as entered, never translated.
- The catalogue becomes the default page after login (P002-FR14).

## Not in this phase
- The Borrow button, eligibility messages and loan count (P004-FR03–FR07): phase 05.

## Acceptance
P003-AC1–AC6, P002-AC8, P007-AC1. Also: search returns in under 1 second with 50,000 books.

## Questions to settle first
- What does the page of a retired book show when opened by direct link?

## Planning notes
- Build a 50,000-book test dataset, with Arabic and English titles, to measure the performance target.
- Availability must never be stale, so check the caching behaviour of this Next.js version before choosing one.
- Very short search terms can't use a trigram index well. Measure one- and two-letter searches too.

## Prompts

```text
/speckit-specify Phase 04 Search and Book Details, from phases/04-search-and-book-details.md, prds/P003-catalogue-search.md and prds/P004-book-details.md. Cover all of P003 plus P004-FR01 and P004-FR02: public search with filters, sorting and paging, and a book page with availability. Inherit the acceptance criteria listed in the phase file and cite IDs. Exclude everything under "Not in this phase".
```

```text
/speckit-plan Follow phases/04-search-and-book-details.md, T200, T110, T310 and T800 in tdrs/, and Engineering/database.md (sections 3.2 and 4.2) as fixed technical context.
```
