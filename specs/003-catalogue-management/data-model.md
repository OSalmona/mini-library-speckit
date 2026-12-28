# Data Model: Catalogue Management

Design source: [`Engineering/database.md`](../../Engineering/database.md) §3.2, §3.3, §4 and §5.4. IDs are `uuid` from `gen_random_uuid()`; moments are `timestamptz`. Checks, partial indexes and the copy-ID function are raw SQL in the migration (T400-R5).

## `book`

| Column | Type | Rules |
|--------|------|-------|
| `id` | uuid | Primary key |
| `isbn` | text | Unique (BR-08); `CHECK (isbn ~ '^97[89][0-9]{10}$')` |
| `title` | text | 1 to 300 characters; `CHECK (title <> '')` |
| `authors` | text[] | At least one; `CHECK (authors IS NOT NULL AND cardinality(authors) > 0)` |
| `publication_year` | integer, nullable | `CHECK (publication_year >= 1000)`; the upper limit is checked on input |
| `description` | text, nullable | Up to 5,000 characters |
| `cover_url` | text, nullable | `CHECK (cover_url LIKE 'https://%')` (P007-D8) |
| `search_text` | text | Title, authors and ISBN through `normaliseForSearch()`; written on every insert and update |
| `retired_at` | timestamptz, nullable | Set when retired, cleared when restored |
| `created_at`, `updated_at` | timestamptz | |

Indexes: `(title)`, `(created_at)`, and GIN trigram on `search_text` where `retired_at IS NULL`.

## `category`

| Column | Type | Rules |
|--------|------|-------|
| `id` | uuid | Primary key |
| `name` | citext | Unique, 1 to 100 characters; `CHECK (name <> '')` |

## `book_category`

`book_id` and `category_id`, together the primary key. Index `(category_id, book_id)`. Both foreign keys are `ON DELETE RESTRICT`. Editing a book replaces its rows.

## `copy`

| Column | Type | Rules |
|--------|------|-------|
| `id` | uuid | Primary key |
| `code` | text | Unique; created by the database, never changed (research R3); `CHECK (code ~ '^C-[0-9]{6,}$')` |
| `book_id` | uuid | Foreign key, `ON DELETE RESTRICT` |
| `retired_at` | timestamptz, nullable | Set once, never cleared |
| `created_at` | timestamptz | |

Index: `(book_id) WHERE retired_at IS NULL`, and `(book_id)` for the full copy list.

## `loan`

Created now with its full design, because retiring reads it. No code in this phase writes it.

| Column | Type | Rules |
|--------|------|-------|
| `id` | uuid | Primary key |
| `member_id` | text | Foreign key to `user`, `ON DELETE RESTRICT` |
| `copy_id` | uuid | Foreign key to `copy`, `ON DELETE RESTRICT` |
| `status` | `LoanStatus` | `ACTIVE` or `RETURNED`; default `ACTIVE` |
| `borrowed_at` | timestamptz | Default now |
| `due_date` | date | Cairo date, set by the service in phase 05 |
| `returned_at` | timestamptz, nullable | |
| `returned_by_id` | text, nullable | Foreign key to `user`, `ON DELETE RESTRICT` |

Constraints and indexes, all from `database.md` §4: the unique partial index `loan_one_active_per_copy`; `CHECK ((status = 'RETURNED') = (returned_at IS NOT NULL))`; `CHECK (returned_at IS NULL OR returned_by_id IS NOT NULL)`; and the member, due-date and history indexes.

## Derived values, never stored

- **Total copies**: copies with `retired_at IS NULL`.
- **On loan**: those with a loan where `returned_at IS NULL`.
- **Copy status**: retired, else on loan, else available.

## Input rules

| Field | Clean-up | Accepted |
|-------|----------|----------|
| Title | Trim | 1 to 300 characters |
| Authors | One per line; trim, drop empty and repeated lines | 1 to 20 names of up to 100 characters |
| ISBN | Research R1 | Valid ISBN-10 or ISBN-13 |
| Categories | IDs of existing ones; new names one per line, trimmed, repeats dropped ignoring case | Up to 20 in all, names up to 100 characters |
| Publication year | Digits to 0-9; empty means none | Whole number from 1000 to next year (Cairo) |
| Description | Trim; empty means none | Up to 5,000 characters |
| Cover address | Trim; empty means none | `https` address, up to 2,048 characters |
| Copies | Digits to 0-9 | Whole number, 0 to 100 with a new book, 1 to 100 later |

## State changes

**Book**

| From | Event | To |
|------|-------|----|
| — | Added | Active, with 0 to 100 new copies |
| Active | Retired, no copy on loan | Retired, with all its copies |
| Active | Retired, a copy on loan | Refused; nothing changes |
| Active | Copies added | Active |
| Retired | Copies added | Refused |
| Retired | Restored | Active, 0 copies (P007-D9) |
| Any | Edited | Unchanged state |

**Copy**

| From | Event | To |
|------|-------|----|
| — | Added | Available |
| Available | Retired | Retired, for good |
| On loan | Retired | Refused |

## Transactions

Lock order is `book` → `copy` by `id` → `loan` (T210-R4).

| Operation | Locks and steps |
|-----------|-----------------|
| Add a book (T5) | Insert the book or stop at the existing ISBN; insert missing categories in name order; link them; insert copies |
| Edit a book | Lock the book; update it; insert missing categories; replace the links |
| Add copies (T6) | Lock the book; refuse if retired; insert |
| Retire a copy (T7) | Lock the copy; refuse if retired or on loan; update |
| Retire a book (T8) | Lock the book, then its copies; refuse if already retired or any copy is on loan; update both |
| Restore a book (new) | One conditional update (research R10) |
