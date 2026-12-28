# P001 — Product Overview

| Field | Value |
|-------|-------|
| Status | Draft |
| Version | 0.5 |
| Last updated | 2026-12-27 |
| Owner | Product owner — Mini Library |
| Depends on | — |

## Summary
Mini Library is a small library system. Members register, find books in the catalogue, and borrow physical copies under fair rules: at most 3 books at a time, returned within 14 days, with a 5 EGP/day fine for late returns. This PRD owns the **product scope**: who the users are, the platform, the languages, and what is in or out of v1. P002–P007 own the detailed behavior of each feature.

## Decisions
| ID | Decision | Source |
|----|----------|--------|
| P001-D1 | The product covers account access, catalogue search, book details, borrowing, returns and fines, and catalogue management. | Product brief (2026-12-23) |
| P001-D2 | Lending is of **physical copies**; one book (title) may have many copies. | Product brief ("available copies") |
| P001-D3 | The only currency is **EGP** (Egyptian Pound). | Product brief |
| P001-D4 | There is a **Librarian** (staff) role that manages the catalogue, records returns, and marks fines paid. | Product owner (2026-12-23) |
| P001-D5 | v1 is a **responsive web app** (desktop and mobile browsers) for **one library branch**. | Product owner (2026-12-23) |
| P001-D6 | The UI is **bilingual: English and Arabic**, with a right-to-left layout for Arabic. | Product owner (2026-12-23) |
| P001-D7 | Members receive **email reminders** about due and overdue books (behavior owned by P006). | Product owner (2026-12-23) |
| P001-D8 | **Arabic is the default language** for every first-time visitor; users can switch to English. | Product owner (2026-12-23) |
| P001-D9 | The Arabic UI shows numbers in **Arabic-Indic digits (٠-٩)**. Users may type either kind of digit. | Product owner (2026-12-23) |
| P001-D10 | Every screen meets **WCAG 2.2 level AA**. | Product owner (2026-12-27) |
| P001-D11 | v1 has a **light theme only**. | Product owner (2026-12-27) |
| P001-D12 | Supported browsers are **Chrome, Edge and Firefox 111+ and Safari 16.4+**, on desktop and mobile. | Product owner (2026-12-27) |

## Problem statement
A library needs to:
- Let people find out which books exist and which are available right now.
- Lend copies without one member holding too many at once.
- Get books back on time, with a clear consequence when they aren't.

## Goals
| ID | Goal | Measured by |
|----|------|-------------|
| G-1 | Members self-register and log in without staff help | % of accounts created via self-service |
| G-2 | Anyone finds a book and sees its availability in under a minute | Time from search to book page |
| G-3 | No member ever breaks the borrowing rules | 0 loans violating BR-01 or BR-09 |
| G-4 | Late returns are always fined correctly | 0 fine calculation errors |

## Users & roles
| Role | Description | Capabilities | Defined in |
|------|-------------|--------------|------------|
| Visitor | Not logged in | Browse and search the catalogue, view books, register, log in | P002–P004 |
| Member | Registered, logged-in user | Everything a visitor can do, plus borrow and see their own loans and fines | P002–P006 |
| Librarian | Library staff (P001-D4) | Manage catalogue and copies, record returns, mark fines paid | P006, P007 |

## Core user journey
```
Visitor ──► Search catalogue (P003) ──► View book (P004)
                                           │
                                           ▼  wants to borrow
                              Register / Login (P002), email verified
                                           │
                                           ▼
                Copy available? Under 3 loans? No overdue books or unpaid fines? (P004/P005)
                         │ yes                              │ no
                         ▼                                  ▼
                      Borrow (P005)                Reason shown
                         │
                         ▼
             Email reminders (P006) ─► Return within 14 days (P006)
                                       Late → 5 EGP per day
```

## Cross-cutting requirements
| ID | Requirement |
|----|-------------|
| P001-FR01 | Every screen and every email is available in English and Arabic; the user can switch language at any time, and the choice is remembered. |
| P001-FR02 | The Arabic UI uses a right-to-left layout. |
| P001-FR03 | The app is usable on screens 360 px wide and larger. |
| P001-FR04 | Book data (titles, authors) is shown as entered and is not translated. |
| P001-FR05 | A first-time visitor sees Arabic (P001-D8). |
| P001-FR06 | Number fields (phone, National ID, ISBN, search) accept both 0-9 and ٠-٩ (P001-D9). |
| P001-FR07 | Every screen meets WCAG 2.2 level AA in both languages (P001-D10). |
| P001-FR08 | The app uses one light theme, whatever the device setting (P001-D11). |
| P001-FR09 | Every screen works in the supported browsers (P001-D12). |

## Glossary
| Term | Meaning |
|------|---------|
| Book (title) | A catalogue entry: title, author, ISBN, and so on. One book can have many copies. |
| Copy | One physical item of a book that can be lent. |
| Available copy | A copy that is not on loan and not retired. |
| Loan | A record that a member borrowed a specific copy on a specific date. |
| Active loan | A loan not yet returned (includes overdue loans). |
| Due date | Borrow date + 14 days (BR-02). |
| Overdue | An active loan past its due date. |
| Fine | Money owed for a late return: 5 EGP per late day (BR-03). |

## Assumptions
None open. All earlier assumptions are now decisions (P001-D4, P001-D5).

## Open questions
None open.

## Out of scope (v1)
- Online payment of fines (P006-D4).
- Reservations, hold queues and loan renewals (P005-D6).
- E-books, more than one branch, SMS notifications.
- A dark theme or a theme switch (P001-D11).

## Change history
| Version | Date | Change |
|---------|------|--------|
| 0.1 | 2026-12-23 | Created from product brief. |
| 0.2 | 2026-12-23 | Renumbered to P001; assumptions and questions moved in. |
| 0.3 | 2026-12-23 | Product owner decisions: Librarian role, web app with one branch, English + Arabic, email reminders. Visitors can now browse the catalogue (P002-D3). |
| 0.4 | 2026-12-23 | Product owner decisions: Arabic default language (D8), Arabic-Indic digits (D9). |
| 0.5 | 2026-12-27 | Product owner decisions from the phase 01 clarification: accessibility (D10, FR07), light theme only (D11, FR08), supported browsers (D12, FR09). |
