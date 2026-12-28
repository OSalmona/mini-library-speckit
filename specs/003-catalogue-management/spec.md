# Feature Specification: Catalogue Management

**Feature Branch**: `003-catalogue-management`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User description: none given. The prompt in the phase file was used: "Phase 03 Catalogue Management, from phases/03-catalogue-management.md and prds/P007-catalogue-management.md. Cover P007-FR01 to P007-FR07: librarians add and edit books, add copies, and retire copies and books. Inherit the acceptance criteria listed in the phase file and cite IDs. Exclude everything under 'Not in this phase'."

**Sources**: [Phase 03](../../phases/03-catalogue-management.md), [P007](../../prds/P007-catalogue-management.md), [P001](../../prds/P001-product-overview.md), and the TDRs cited by ID below. If this spec disagrees with a PRD or an accepted TDR, the PRD or TDR wins.

## Clarifications

### Session 2026-12-28

- Q: Is a cover image a web address or an uploaded file? → A: A web address. No files are stored (P007-D8).
- Q: What happens when a librarian adds a book whose ISBN belongs to a retired book? → A: They are offered to restore it. Its old copies stay retired (P007-D9).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Add a book with its copies (Priority: P1)

A librarian enters a book's title, authors and ISBN, plus any optional details, and says how many copies the library has. The book is saved with its copies, and each copy has its own ID to write on the item. If something is wrong, the librarian sees what to fix next to each field and keeps what they typed.

**Why this priority**: Without books there is nothing to search or borrow (P007-US1, P007-US3).

**Independent Test**: As a librarian, add a book with 3 copies and check its details and the 3 copy IDs. Then submit each kind of invalid detail and an ISBN already in use.

**Acceptance Scenarios**:

1. **Given** an ISBN that is not in the catalogue, **when** a librarian adds a book with a title, an author and 3 copies, **then** the book is saved with 3 copies, each with a different copy ID (P007-FR01, FR03).
2. **Given** a book with ISBN X exists, **when** a librarian adds another book with ISBN X, **then** it is rejected with an error on the ISBN field (P007-AC2, BR-08).
3. **Given** a book was added with its 13-digit ISBN, **when** a librarian adds one with the 10-digit form of the same ISBN, **then** it is rejected as a duplicate.
4. **Given** an ISBN typed in Arabic-Indic digits, or with dashes or spaces, **when** the book is saved, **then** it is treated as the same ISBN typed in plain 0-9 digits (P001-FR06).
5. **Given** a missing title, no author, or an ISBN whose check digit is wrong, **when** the form is submitted, **then** nothing is saved, each error is next to its field and the other values are kept.
6. **Given** a category that doesn't exist yet, **when** a librarian saves a book with it, **then** the category is created and is available for other books.

---

### User Story 2 - Only librarians manage the catalogue (Priority: P1)

Catalogue management is for library staff. Members and visitors can't open its pages or make changes in any other way.

**Why this priority**: Anyone could otherwise change or empty the catalogue (P007-FR07).

**Independent Test**: Open each management page and attempt each change as a visitor, a member and a librarian.

**Acceptance Scenarios**:

1. **Given** a logged-in member, **when** they open a catalogue management address, **then** access is denied and nothing about the page's content is shown (P007-AC7).
2. **Given** a visitor, **when** they open a catalogue management address, **then** they are asked to log in, and return to that page if they are a librarian (P002-FR19).
3. **Given** a member or visitor, **when** they send a change directly without using the page, **then** it is refused and nothing changes.
4. **Given** a librarian, **when** they look at the site's navigation, **then** it includes catalogue management. Members and visitors don't see it.

---

### User Story 3 - Find a book and correct it (Priority: P2)

A librarian looks through the list of books, finds one by title, author or ISBN, and corrects its details.

**Why this priority**: Typing mistakes happen, and a wrong title or ISBN hides a book from members (P007-US4).

**Independent Test**: With several books in the catalogue, find one by part of its title, change its details and check that the new details are shown.

**Acceptance Scenarios**:

1. **Given** books in the catalogue, **when** a librarian opens the list, **then** each entry shows the title, authors, ISBN, total copies and copies on loan.
2. **Given** many books, **when** the librarian enters part of a title, an author or an ISBN, **then** only matching books are listed.
3. **Given** a book, **when** the librarian changes its details and saves, **then** the new details are shown everywhere (P007-FR04).
4. **Given** another book has ISBN X, **when** the librarian changes this book's ISBN to X, **then** it is rejected and nothing changes (BR-08).
5. **Given** a book with copies on loan, **when** the librarian edits its details, **then** the change is saved and the loans are unaffected.

---

### User Story 4 - Add more copies (Priority: P2)

The library buys more copies of a book it already has, and a librarian adds them.

**Why this priority**: More copies let more members borrow (P007-US3).

**Independent Test**: Add 2 copies to a book that has 3 and check that it has 5, all with different IDs.

**Acceptance Scenarios**:

1. **Given** a book with 3 copies, **when** a librarian adds 2, **then** it has 5 copies with 5 different copy IDs, and the existing IDs are unchanged (P007-FR03).
2. **Given** a number of copies that is zero, negative, not a whole number or above the limit, **when** it is submitted, **then** it is rejected and no copies are added.
3. **Given** a retired book, **when** a librarian tries to add copies, **then** it is rejected.

---

### User Story 5 - Retire a copy or a book (Priority: P2)

A copy is lost or damaged, or the library stops offering a book. A librarian retires it so that members are no longer offered it. Its loan history is kept.

**Why this priority**: Members must not be offered what doesn't exist (P007-US5, P007-D4).

**Independent Test**: Retire a free copy and a book with no loans. Then try to retire a copy that is on loan, and its book.

**Acceptance Scenarios**:

1. **Given** a copy that is not on loan, **when** a librarian retires it and confirms, **then** the book's total goes down by one and the copy is shown as retired (P007-FR05, BR-08).
2. **Given** a copy on an active loan, **when** a librarian tries to retire it, **then** it is rejected with the reason and nothing changes (P007-AC6).
3. **Given** a book with no copies on loan, **when** a librarian retires it and confirms, **then** the book and all of its copies are retired (P007-FR06).
4. **Given** a book with at least one copy on loan, **when** a librarian tries to retire it, **then** it is rejected with the reason, and neither the book nor any copy changes (P007-FR06).
5. **Given** a retired book or copy that was borrowed in the past, **when** its loan history is checked, **then** the history is complete (P007-D4).

---

### User Story 6 - Restore a retired book (Priority: P3)

A book was retired by mistake, or the library offers it again. A librarian restores it instead of being blocked by its ISBN.

**Why this priority**: It is rare, but without it a mistaken retirement could never be undone (P007-D9).

**Independent Test**: Retire a book with 3 copies, add a book with the same ISBN, accept the offer to restore, and add 2 copies.

**Acceptance Scenarios**:

1. **Given** a retired book with ISBN X, **when** a librarian adds a book with ISBN X, **then** nothing is saved, and they see the retired book with an offer to restore it (P007-AC8).
2. **Given** that offer, **when** the librarian accepts it, **then** the book is back in the catalogue with its earlier details and 0 copies, and the details just typed are not used (P007-AC8).
3. **Given** a restored book, **when** the librarian adds 2 copies, **then** it has 2 copies with new IDs, and the old copies are still retired.

---

### Edge Cases

- Two librarians add the same ISBN at the same moment: one book is created and the other librarian sees the duplicate error.
- Two librarians edit the same book at the same moment: the last save wins.
- A copy is borrowed at the moment it is being retired: only one of the two succeeds.
- A form is submitted twice by a double click: the book is not created twice.
- A book is saved with no copies, or all its copies are retired: it stays in the catalogue with 0 copies.
- A copy or book is retired twice: the second attempt changes nothing and says it is already retired.
- The same category or author is entered twice for one book, or a category differs only in letter case: it is stored once.
- Titles and authors in Arabic, English or both are shown as entered, in the right reading direction (P001-FR04).
- An address for a book that doesn't exist shows the not-found page.
- A book is given the ISBN of a retired book while being edited: it is rejected as a duplicate, with no offer to restore.
- Two librarians restore the same book at the same moment: it is restored once, and the second is told it is already in the catalogue.
- A cover image address is valid but shows no image: the book is still usable, with a placeholder in place of the cover.

## Requirements *(mandatory)*

### Functional Requirements

**Access**

- **FR-001**: Only librarians MUST be able to open catalogue management or make any change in it. This MUST be checked for every page and every change, not only by hiding links (P007-FR07, Constitution IV).
- **FR-002**: Librarians MUST be able to reach catalogue management from the site's navigation.

**Books**

- **FR-003**: A librarian MUST be able to add a book with a title, at least one author and an ISBN (all required), and optionally categories, publication year, description and cover image (P007-FR01).
- **FR-004**: The ISBN MUST be a valid ISBN-10 or ISBN-13, including its check digit. It MUST accept 0-9 and Arabic-Indic digits, dashes and spaces. Both forms of one ISBN MUST count as the same ISBN (P001-FR06, BR-08).
- **FR-005**: A book whose ISBN is already in the catalogue MUST be rejected, including when two are saved at the same moment (P007-FR02, BR-08).
- **FR-006**: A librarian MUST be able to choose existing categories and add new ones while adding or editing a book. Category names MUST be unique, ignoring letter case (P003-D8).
- **FR-007**: A cover image MUST be optional and given as a secure (https) web address. Any other kind of address MUST be rejected. Files MUST NOT be uploaded (P007-D8).
- **FR-008**: When a librarian adds a book whose ISBN belongs to a retired book, nothing MUST be saved, and the system MUST show that book and offer to restore it (P007-FR02, FR17).
- **FR-009**: A librarian MUST be able to edit all of a book's details, including its ISBN, at any time, with the same rules as adding (P007-FR04).
- **FR-010**: Errors MUST appear next to their field and entered values MUST be kept.

**Copies**

- **FR-011**: A librarian MUST be able to add from 0 to 100 copies while adding a book, and from 1 to 100 at a time later (P007-FR03).
- **FR-012**: Each copy MUST get a unique ID from the system. An ID MUST never change or be reused, even after the copy is retired (BR-08).
- **FR-013**: A librarian MUST be able to see every copy of a book, with its ID and whether it is available, on loan or retired.

**Retiring and restoring**

- **FR-014**: A librarian MUST be able to retire a copy that is not on an active loan. A copy on loan MUST be refused with the reason (P007-FR05).
- **FR-015**: A librarian MUST be able to retire a book, with all of its copies, only when none is on loan. Otherwise nothing MUST change (P007-FR06).
- **FR-016**: Retiring MUST ask for confirmation first.
- **FR-017**: Retired books and copies MUST be kept with their loan and fine history, and MUST NOT count in totals (P007-D4, BR-08).
- **FR-023**: A librarian MUST be able to restore a retired book, from the offer in FR-008 or from the book itself. It MUST keep its saved details and loan history. Its retired copies MUST stay retired, so it has 0 copies until new ones are added. A retired copy can't be restored (P007-FR17, P007-D9).

**Librarian list**

- **FR-018**: The system MUST give librarians a list of books, in pages, showing title, authors, ISBN, total copies and copies on loan.
- **FR-019**: A librarian MUST be able to narrow the list by part of a title, author or ISBN. Arabic spelling variants MUST match each other (P003-D7).
- **FR-020**: Retired books MUST be hidden from the list by default, and a librarian MUST be able to show them, clearly marked.

**Display and data**

- **FR-021**: Every screen MUST be available in Arabic and English and meet the phase 01 standards for layout, accessibility and browsers (P001-FR01 to FR03, FR07, FR09). ISBNs and copy IDs MUST be shown in 0-9 digits in both languages (T110-R13).
- **FR-022**: The setup command MUST be able to add sample books for development, safely more than once. Sample books MUST NOT be added in production (T400-R8).

### Key Entities

- **Book**: a title in the catalogue. Has a title, one or more authors, a unique ISBN, optional year, description and cover image, and may be retired.
- **Category**: a genre with a unique name. A book can have several, and a category can have many books.
- **Copy**: one physical item of exactly one book, with a unique ID. May be retired.
- **Loan**: a record that a member borrowed a copy. This phase only reads loans, to know which copies are out. Phase 05 creates them.

### Out of Scope

- Public search and book pages, and P007-AC1, which checks search results: phase 04.
- Borrowing and returning: phases 05 and 06.
- ISBN auto-fill and CSV import (P007-FR08 to FR16): phase 08.
- Renaming, merging or deleting categories on their own.
- Printing labels, purchasing and suppliers (P007 out of scope).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A librarian can add a book with 3 copies in under 2 minutes.
- **SC-002**: When 20 attempts to add the same ISBN arrive at once, exactly one book exists afterwards.
- **SC-003**: No copy on loan is ever retired, including when the borrowing and the retiring happen at the same moment.
- **SC-004**: 100% of catalogue management pages and changes refuse visitors and members.
- **SC-005**: With 50,000 books, a librarian finds a book by title, author or ISBN and sees the results in under 1 second.
- **SC-006**: Every task in this feature can be completed in Arabic and in English, at 360 px width and with only a keyboard.

## Assumptions

- Phase 02 is in place: librarians log in with their account, and the first one is created by the setup command.
- ISBNs are required, as P007-FR01 states. Items without one are not catalogued in v1.
- Copy IDs are generated by the system, not typed by librarians.
- 100 copies at a time is enough for one branch. Larger loads use the CSV import in phase 08.
- A book can be saved with 0 copies, because items may arrive later.
- Titles are up to 300 characters, author and category names up to 100, and descriptions up to 5,000. The publication year is from 1000 to next year.
- "At any time" in P007-FR04 includes books that are on loan or retired.
- When two librarians edit one book at the same moment, the last save wins, which suits a small staff.
- Until phase 05, tests create loans directly, because nothing in the app does yet.
