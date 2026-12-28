# P007 — Catalogue Management

| Field | Value |
|-------|-------|
| Status | Draft |
| Version | 0.4 |
| Last updated | 2026-12-28 |
| Owner | Product owner — Mini Library |
| Depends on | P001 (Librarian role) |

## Summary
This PRD owns the decision of **how books and copies get into the system**. Librarians manage the catalogue in the app. They can add books by hand, import them from a CSV file, or have book details filled in automatically from the ISBN.

## Decisions
| ID | Decision | Source |
|----|----------|--------|
| P007-D1 | Librarians manage books and copies **in the app**. | Product owner (2026-12-23) |
| P007-D2 | v1 includes a **CSV bulk import** of books and copies. | Product owner (2026-12-23) |
| P007-D3 | v1 includes **ISBN auto-fill**: book details are fetched from an external book API. | Product owner (2026-12-23) |
| P007-D4 | Retiring a book or copy is a **soft delete**: it is hidden from search, and its loan and fine history is kept. | Product owner (2026-12-23) |
| P007-D5 | ISBN auto-fill uses **Open Library**, falling back to **Google Books** when Open Library finds nothing. | Product owner (2026-12-23) |
| P007-D6 | A CSV row whose ISBN already exists **adds copies** and never changes the book's details. | Product owner (2026-12-23) |
| P007-D7 | A CSV import may contain at most **10,000 rows**. | Product owner (2026-12-23) |
| P007-D8 | A cover image is a **web address**. Files are not uploaded or stored. | Product owner (2026-12-28) |
| P007-D9 | A retired **book can be restored** when a librarian adds its ISBN again. Its retired copies stay retired. | Product owner (2026-12-28) |

## Business rules

### BR-08 — Books and copies
- Every **copy** belongs to exactly one **book** and has a unique copy ID.
- A book's **ISBN is unique** in the catalogue.
- Total copies = copies that aren't retired. Available copies = total copies − copies on active loans.

## User stories
| ID | As a… | I want to… | So that… |
|----|-------|------------|----------|
| P007-US1 | Librarian | add a new book, with details filled in from its ISBN | cataloguing is fast and correct |
| P007-US2 | Librarian | import many books at once from a CSV file | I can load the existing collection |
| P007-US3 | Librarian | add copies to a book | more members can borrow it |
| P007-US4 | Librarian | edit book details | the catalogue stays correct |
| P007-US5 | Librarian | retire a copy or a whole book | members aren't offered what doesn't exist |

## Functional requirements

### Manual management
| ID | Requirement |
|----|-------------|
| P007-FR01 | A librarian adds a book with **title**, **author(s)** and **ISBN** (required), and optionally one or more categories (P003-D8), publication year, description and cover image address (P007-D8). |
| P007-FR02 | A book with an ISBN that already exists is rejected (BR-08). If that book is retired, the librarian is offered to restore it (P007-FR17). |
| P007-FR03 | A librarian adds N copies to a book, and each copy gets a unique copy ID. |
| P007-FR04 | A librarian can edit book details at any time. |
| P007-FR05 | A librarian can retire a copy, but not while it's on an active loan. |
| P007-FR06 | A librarian can retire a book only when none of its copies are on loan. Retired books disappear from search (P003-FR12). |
| P007-FR07 | Only librarians can open catalogue management. |
| P007-FR17 | A librarian can restore a retired book. It keeps its details and loan history, its retired copies stay retired, and new copies can be added (P007-D9). |

### ISBN auto-fill
| ID | Requirement |
|----|-------------|
| P007-FR08 | When a librarian enters an ISBN, the system looks it up in Open Library, then Google Books (P007-D5), and fills in the title, authors, year, description and cover. |
| P007-FR09 | The librarian reviews and can edit the fetched data before saving. Nothing is saved automatically. |
| P007-FR10 | If the lookup fails or finds nothing, the librarian sees "No details found — please enter manually", and manual entry still works. |

### CSV bulk import
| ID | Requirement |
|----|-------------|
| P007-FR11 | A librarian uploads a CSV file with columns: `isbn, title, authors, categories, year, copies`. Several authors or categories are separated by `;`. A downloadable template is provided. |
| P007-FR12 | Before anything is saved, the system validates every row and shows a preview: rows that will be created, rows where copies will be **added** to an existing ISBN, and rows with errors and the reason. |
| P007-FR13 | The librarian confirms the import. Valid rows are imported, error rows are skipped, and a downloadable error report is produced. |
| P007-FR14 | The import accepts UTF-8 files with Arabic text. |
| P007-FR15 | A file with more than 10,000 rows is rejected before validation, with a message to split it (P007-D7). |
| P007-FR16 | A row whose ISBN exists adds `copies` copies and ignores its other columns (P007-D6). |

## Acceptance criteria
- **P007-AC1** — **Given** I'm a librarian, **when** I add a book with a new ISBN and 3 copies, **then** search shows it as "3 of 3 copies available".
- **P007-AC2** — **Given** a book with ISBN X exists, **when** I add another book with ISBN X, **then** it's rejected.
- **P007-AC3** — **Given** I enter a known ISBN, **then** the title and author are filled in for me to review.
- **P007-AC4** — **Given** a CSV with 10 valid rows and 2 rows missing a title, **when** I import it, **then** 10 books are created and the error report lists the 2 bad rows.
- **P007-AC5** — **Given** a CSV row whose ISBN already exists with `copies = 2`, **then** 2 copies are added to the existing book.
- **P007-AC6** — **Given** a copy is on loan, **when** I try to retire it, **then** it's rejected.
- **P007-AC7** — **Given** I'm a member, **when** I open a catalogue management URL, **then** access is denied.
- **P007-AC8** — **Given** a retired book with ISBN X, **when** I add a book with ISBN X, **then** I'm offered to restore it, and after restoring it has 0 copies until I add new ones.

## Assumptions
None open.

## Open questions
None open.

## Out of scope (v1)
- Purchasing and acquisitions, supplier management, printing barcode labels.

## Change history
| Version | Date | Change |
|---------|------|--------|
| 0.1 | 2026-12-23 | Created during the PRD review to fill the "where do books come from" gap. |
| 0.2 | 2026-12-23 | Product owner decisions: in-app management, CSV import, ISBN auto-fill, soft delete. Status moved to Draft. |
| 0.3 | 2026-12-23 | Product owner decisions: Open Library + Google Books (D5), CSV adds copies only (D6), 10,000-row limit (D7). No open items. |
| 0.4 | 2026-12-28 | Product owner decisions from the phase 03 specification: cover image as a web address (D8), restoring a retired book (D9, FR17, AC8). |
