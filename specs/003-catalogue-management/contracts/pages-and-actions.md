# Contract: Pages and Actions

All addresses start with `/ar` or `/en`. Every page and action is for **librarians only**: visitors go to login and back, and members get the not-found page (FR-001).

## Pages

| Address | Shows |
|---------|-------|
| `/manage/books?q=&retired=1&page=` | Search box, **Show retired books** choice, 50 books a page, **Add book** |
| `/manage/books/new` | Book form with number of copies (default 1) |
| `/manage/books/[bookId]` | Details, copy list, **Edit**, **Add copies**, and **Retire** or **Restore** |
| `/manage/books/[bookId]/edit` | Book form without copies |

- Invalid `page`, `q` or `retired` values fall back to their defaults. A `page` past the end shows the last page. A malformed or unknown `bookId` shows the not-found page.
- The list shows title, authors, ISBN, total copies and copies on loan. Retired books are marked in text, not by colour alone.
- The copy list shows each copy ID with **Available**, **On loan** or **Retired**. Who has it is phase 06.
- Titles, authors and categories use `dir="auto"`. ISBNs and copy IDs are left to right in 0-9 digits.
- An empty list says whether the catalogue is empty or nothing matched.
- The header shows **Manage books** to librarians only.

## Actions

All are in `src/actions/books.ts`. Each calls `requireLibrarian` with `extend: true`, parses its input, calls one service function and revalidates on success (T310-R8, T300-R8). Failed forms also return `values`.

| Action | Input | On success |
|--------|-------|------------|
| `createBookAction` | Book fields, `copies` | Opens the new book's page |
| `updateBookAction` | `bookId`, book fields | Opens the book's page |
| `addCopiesAction` | `bookId`, `copies` | Message with the number added |
| `retireCopyAction` | `copyId` | The list shows it as retired |
| `retireBookAction` | `bookId` | The page shows it as retired |
| `restoreBookAction` | `bookId` | Opens the book's page |

Every form also sends `locale`. Forms that open another page also send `scripted`, as in phase 02. When adding fails because the ISBN belongs to a retired book, the result carries `retiredBook: { id, title }`, and the form shows it with a **Restore** button (FR-008).

## Error keys

| Key | When |
|-----|------|
| `validation` | Input is invalid; see `fieldErrors` |
| `books.isbnExists` | Field error: an active book has the ISBN, or any book when editing |
| `books.isbnRetired` | Field error when adding: a retired book has the ISBN |
| `books.notFound` | The book or copy doesn't exist |
| `books.retired` | Adding copies to a retired book, or retiring it again |
| `books.notRetired` | Restoring a book that isn't retired |
| `books.hasLoans` | Retiring a book with a copy on loan |
| `books.copyOnLoan` | Retiring a copy on loan |
| `books.copyRetired` | Retiring a copy again |
