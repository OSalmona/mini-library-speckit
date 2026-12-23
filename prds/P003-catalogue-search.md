# P003 — Catalogue Search

| Field | Value |
|-------|-------|
| Status | Draft |
| Version | 0.4 |
| Last updated | 2026-12-23 |
| Owner | Product owner — Mini Library |
| Depends on | P002 (public access), P007 (catalogue data) |

## Summary
This PRD owns the decision of **how anyone finds books** and sees at a glance which ones are available to borrow now.

## Decisions
| ID | Decision | Source |
|----|----------|--------|
| P003-D1 | The catalogue can be searched by anyone, logged in or not (P002-D3). | Product owner (2026-12-23) |
| P003-D2 | Results show **all** books with their availability status. An **"Available only"** filter exists and is **OFF by default**. | Product owner (2026-12-23) |
| P003-D3 | Books can have a **category/genre**, and search can filter by it. | Product owner (2026-12-23) |
| P003-D4 | Unavailable books show only "Not available". No "expected back" date is shown. | Product owner (2026-12-23) |
| P003-D5 | Search matches **title, author and ISBN**. Descriptions are not searched. | Product owner (2026-12-23) |
| P003-D6 | The target catalogue size is up to **50,000 books**. | Product owner (2026-12-23) |
| P003-D7 | Arabic search treats أ/إ/آ/ا as the same letter, ة as ه, and ى as ي, and ignores diacritics (tashkeel). | Product owner (2026-12-23) |
| P003-D8 | A book can have **several categories**. | Product owner (2026-12-23) |

## Business rules
This PRD owns no rules. It uses BR-04 (P004) for the definition of "available".

## User stories
| ID | As a… | I want to… | So that… |
|----|-------|------------|----------|
| P003-US1 | Visitor or member | search by title, author or ISBN | I find a specific book quickly |
| P003-US2 | Visitor or member | see which results have available copies | I don't open books I can't borrow |
| P003-US3 | Visitor or member | filter to available books or a category | I browse what I can take home today |

## Functional requirements
| ID | Requirement |
|----|-------------|
| P003-FR01 | Search works without login (P003-D1). |
| P003-FR02 | One search box matches **title**, **author** and **ISBN**. Matching is partial and ignores letter case ("harry" matches "Harry Potter"). |
| P003-FR03 | Search works for both Arabic and English text (P001-D6). Arabic matching ignores letter variants and diacritics (P003-D7). |
| P003-FR04 | An empty search lists the whole catalogue, subject to filters. |
| P003-FR05 | Each result shows the title, author, publication year, cover (if any), categories (if any) and availability: "Available (N of M copies)" or "Not available". |
| P003-FR06 | The **"Available only"** filter is **OFF by default**. When on, it shows only books with at least 1 available copy (BR-04). |
| P003-FR07 | There is a category filter. Selecting several categories shows books in **any** of them. |
| P003-FR08 | The default sort is relevance; the user can switch to title (A–Z) or newest. |
| P003-FR09 | Results show 20 per page. |
| P003-FR10 | When nothing matches, show "No books match your search" with a hint to clear filters. |
| P003-FR11 | Clicking a result opens the book details page (P004). |
| P003-FR12 | Retired books (P007) are never shown. |

## Non-functional requirements
- Results return in under 1 second for a catalogue of up to 50,000 books.
- Availability counts always reflect the current state, with no stale counts after a borrow or return.

## Acceptance criteria
- **P003-AC1** — **Given** "Clean Code" by Robert Martin is in the catalogue, **when** I search "clean" without logging in, **then** it appears.
- **P003-AC2** — **Given** I search "martin", **then** books by authors named Martin appear.
- **P003-AC3** — **Given** a book with 0 available copies, **then** by default it appears marked "Not available"; **when** I turn "Available only" ON, it is hidden.
- **P003-AC4** — **Given** I filter by category "Science", **then** only books with that category (among others) appear.
- **P003-AC5** — **Given** an Arabic title "الأيام", **when** I search "الايام", **then** it appears.
- **P003-AC6** — **Given** I search "zzzz", **then** I see "No books match your search".

## Assumptions
None open.

## Open questions
None open.

## Out of scope (v1)
- Recommendations, reading lists, ratings or reviews, advanced boolean search, searching descriptions.

## Change history
| Version | Date | Change |
|---------|------|--------|
| 0.1 | 2026-12-23 | Created. |
| 0.2 | 2026-12-23 | Renumbered to P003. |
| 0.3 | 2026-12-23 | Product owner decisions: public search, filter OFF by default, categories, no expected-back date, defaults confirmed. Added Arabic search (A1) and single category (A2). |
| 0.4 | 2026-12-23 | Product owner decisions: Arabic normalisation confirmed (D7); several categories per book (D8). No open items. |
