# Research: Catalogue Management

Decisions behind [plan.md](./plan.md). The TDRs and `Engineering/database.md` settle most of the design; this file covers what they leave open. Timings were measured on 2026-12-28 on the development PostgreSQL 18, using temporary tables.

## R1. ISBN

- **Decision**: `src/lib/isbn.ts` turns input into an ISBN-13 or nothing. It converts Arabic-Indic digits, removes spaces and dashes, accepts a final `X` or `x` in an ISBN-10, checks the check digit, and converts ISBN-10 to ISBN-13. ISBN-13 must start with 978 or 979.
- **Rationale**: Storing one form lets the unique index catch the same book typed either way (BR-08).
- **Alternatives considered**: an ISBN library (a dependency for about 20 lines); storing what was typed (duplicates get through).

## R2. Duplicate ISBN

- **Decision**: Adding uses `INSERT … ON CONFLICT (isbn) DO NOTHING`. If nothing was inserted, the service looks up the existing book. If it is active, the ISBN field gets `books.isbnExists`; if it is retired, the result also names that book, so the page can offer to restore it. Editing relies on the unique index: the repository turns the violation into a `DuplicateIsbnError`, which the service catches outside the transaction.
- **Rationale**: No gap between checking and inserting, and no failed transaction in the normal case (SC-002).
- **Alternatives considered**: a pre-check alone (two librarians can pass it together).

## R3. Copy IDs

- **Decision**: The database creates them, with a sequence and a small SQL function used as the column's default: `C-` plus at least 6 digits, for example `C-000123`.
- **Rationale**: Sequences never repeat a number, even after a rollback, so an ID is never reused (FR-012). Gaps are harmless.
- **Trap**: `lpad(n, 6, '0')` on its own **cuts** longer numbers: 1234567 becomes 123456, a duplicate. The function pads only shorter numbers. Calling `nextval` twice in one expression would also skip numbers.

## R4. The librarian's list

- **Decision**: 50 books a page, sorted by title, with page numbers in the address (`?q=&retired=1&page=`). The search matches `search_text` with `LIKE '%term%'`, escaping `%`, `_` and `\`. A second query counts all matches. Copy counts are worked out only for the 50 books shown.
- **Measured with 50,000 books and 150,000 copies**:

| Query | Time |
|-------|------|
| One page of a common term, with copy counts | 4 ms |
| Total for a common term | 16 ms |
| Total for one letter, including retired books | 15 ms |
| A rare term, including retired books | 20 ms |
| The last page, with no term | 267 ms |

- **Measured again with the finished service** (median of 8, count and page together): common term 28 ms, rare term 8 ms, ISBN 8 ms, one letter with retired books 17 ms, rare term with retired books 41 ms, last page 269 ms (slowest single run 341 ms).
- **Rationale**: All are well under 1 second (SC-005), so the planned partial index is enough even when retired books are shown.
- **Alternatives considered**: loading by position instead of page number (faster last pages, but no page numbers and more code); a second index that includes retired books (not needed).

## R5. Search text

- **Decision**: `normaliseForSearch()` in `src/lib/search-text.ts` lower-cases, applies P003-D7 (أ/إ/آ→ا, ة→ه, ى→ي, no diacritics), converts digits to 0-9 and joins repeated spaces. A search term that is only digits, spaces and dashes also loses its separators, and a complete ISBN-10 becomes ISBN-13.
- **Rationale**: The same function on both sides is required by T200-R10. Without the last step, an ISBN copied from a book's cover, with dashes, would find nothing.

## R6. Authors and categories in the form

- **Decision**: Authors are typed one per line. Existing categories are checkboxes, and new ones are typed one per line. Repeats are dropped, ignoring letter case for categories. New category names are inserted in sorted order.
- **Rationale**: Works without JavaScript, by keyboard and in both directions. A comma can be part of a name, and Arabic uses a different comma. Sorting prevents deadlocks between two librarians.
- **Alternatives considered**: a tag input (needs JavaScript and careful accessibility work).

## R7. Confirming a retirement

- **Decision**: A native `<details>` element: **Retire** opens a short explanation with the real submit button inside.
- **Rationale**: It asks first (FR-016), works without JavaScript and is accessible as it is.
- **Alternatives considered**: `window.confirm` (no JavaScript-free path, and its buttons follow the browser's language); a dialog library (a new dependency).

## R8. Cover images

- **Decision**: Accept only `https` addresses of up to 2,048 characters. Show them with a plain `<img>` that sends no referrer and loads lazily, on top of a placeholder that stays visible if the image fails.
- **Rationale**: Next.js's image service would make our server fetch addresses typed by people, and needs a fixed list of sites. With a plain `<img>` only the reader's browser contacts the other site.
- **Consequence**: that site sees the reader's network address. This comes with P007-D8.

## R9. Access

- **Decision**: Every page and action calls `requireLibrarian` first. The service functions also take the actor and refuse anyone who isn't a librarian.
- **Rationale**: T310-R6 passes the actor to services, and a second check costs one line.
- **Known limits, from phase 02**: a refused page shows the not-found page but its status is 200, and without JavaScript the visitor sees an empty page. The content is never sent.

## R10. Restoring a book

- **Decision**: One conditional statement clears `retired_at` where it is set. If no row changes, the result is `books.notRetired`. Copies are untouched.
- **Rationale**: It changes one row, so T210-R5 asks for a single statement instead of a lock.

## R11. Double submits

- **Decision**: Buttons are disabled while a form is being sent. A second submission of a new book meets the unique ISBN.
- **Known limit**: without JavaScript, pressing **Add copies** twice quickly can add them twice. The librarian can retire the extra copies.

## R12. Sample books

- **Decision**: `pnpm db:seed:sample` runs `prisma/seed.ts` with `--sample-books`. It adds about 20 Arabic and English books, skips ISBNs that already exist, and refuses to run when `NODE_ENV` is `production`. `pnpm db:seed` stays as it is.
- **Rationale**: T400-R8 names this file, and phase 10 needs the librarian without sample data.
