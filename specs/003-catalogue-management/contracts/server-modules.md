# Contract: Server Modules

Signatures are a guide to shape. Phase 04 reuses the shared helpers.

## Shared helpers

| Module | Exports |
|--------|---------|
| `src/lib/isbn.ts` | `toIsbn13(input)`: the 13 digits, or `undefined` |
| `src/lib/search-text.ts` | `normaliseForSearch(text)`, `toSearchTerm(input)` |
| `src/lib/schemas/books.ts` | `bookSchema`, `createBookSchema`, `copiesSchema`, `bookListParams`, `idSchema` |
| `src/components/use-form-action.ts` | The phase 02 form hook under a general name; the account forms use it too |

`FormField` also accepts a multi-line input.

## `src/server/services/books.ts`

Every function takes the actor, a `CurrentUser`, first, and throws if they aren't a librarian (research R9).

| Function | Result |
|----------|--------|
| `listBooks(actor, { search, includeRetired, page })` | `{ books, total, page, pageCount }` |
| `getManagedBook(actor, bookId)` | Details, categories and copies with status, or `null` |
| `listCategories(actor)` | All categories by name |
| `createBook(actor, input)` | `{ bookId }`, or a failure that may carry `retiredBook` |
| `updateBook(actor, bookId, input)` | Success or a failure |
| `addCopies(actor, bookId, count)` | `{ codes }`, the new copy IDs |
| `retireCopy(actor, copyId)` | Success or a failure |
| `retireBook(actor, bookId)` | Success or a failure |
| `restoreBook(actor, bookId)` | Success or a failure |

Expected failures are returned with a key from [pages-and-actions.md](./pages-and-actions.md#error-keys). Anything else throws.

## Repositories

Each function takes `tx` last (T310-R4).

- `books.ts`: `findBooksPage`, `countBooks`, `findBookById`, `findBookByIsbn`, `insertBook` (returns nothing if the ISBN exists), `updateBook` (throws `DuplicateIsbnError`), `lockBookForUpdate`, `setBookRetired`, `restoreBook`, `findCategories`, `ensureCategories`, `replaceBookCategories`
- `copies.ts`: `createCopies`, `findCopiesWithStatus`, `lockCopyForUpdate`, `lockCopiesOfBookForUpdate`, `hasActiveLoan`, `retireCopies`

## Commands

`pnpm db:seed:sample` adds sample books (research R12).
