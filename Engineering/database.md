# Mini Library — Database Design

This document describes the PostgreSQL schema, how the tables relate, and how each business operation runs as an **ACID transaction**.
It applies these decisions: [T200](../tdrs/T200-database-postgresql.md) (PostgreSQL), [T210](../tdrs/T210-concurrency-row-locking.md) (row locking), [T400](../tdrs/T400-orm-prisma.md) (Prisma), [T500](../tdrs/T500-authentication-better-auth.md) (Better Auth), [T510](../tdrs/T510-login-lockout-and-rate-limiting.md) (lockout and rate limiting), [T310](../tdrs/T310-three-tier-architecture.md) (layering) and [T800](../tdrs/T800-validation-zod.md) (Zod). It also applies the business rules BR-01…BR-11 from the [PRDs](../prds/README.md).
If this document and a TDR disagree, the TDR wins. `prisma/schema.prisma` becomes the source of truth once it exists (T400-R1). This document explains the design behind it.

## 1. Design principles

| # | Principle | Source |
|---|-----------|--------|
| 1 | **The database protects the invariants too.** Rules that must never break (one active loan per copy, unique email, unique ISBN, non-negative fines) are constraints, not only application checks. | T200-R2, T200-R3 |
| 2 | **Derive, don't duplicate.** A copy has no stored "available" flag, and a book has no stored count. Availability is worked out from `copy.retired_at` and active loans. "Overdue" is worked out from `due_date` (P005 loan lifecycle). There is one source of truth and nothing can drift. | BR-04, BR-08 |
| 3 | **Nothing is hard-deleted.** Books and copies are retired with `retired_at` (T200-R7). Loans and fines are permanent history. Foreign keys to history use `ON DELETE RESTRICT`. | P007-D4 |
| 4 | **Money is a whole number of EGP** (`integer`), never `float`. | T200-R6, P006-FR09 |
| 5 | **Moments are `timestamptz` (UTC). Calendar days are `date`, in Africa/Cairo time.** A due date is a calendar day, not a moment, so it is stored as `date`. | T200-R5, P006-D5 |
| 6 | **Every multi-step operation is a single transaction**, opened by a service and executed by repositories (T310-R4, R5). | T400-R6 |

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ SESSION : "has"
    USER ||--o{ ACCOUNT : "has credentials in"
    USER ||--o{ LOAN : "borrows (member)"
    USER ||--o{ LOAN : "records return (librarian)"
    USER ||--o{ FINE : "marks paid (librarian)"
    USER ||--o{ NATIONAL_ID_CHANGE : "is changed"
    USER ||--o{ NATIONAL_ID_CHANGE : "changes (librarian)"

    BOOK ||--o{ COPY : "has"
    BOOK ||--o{ BOOK_CATEGORY : "is in"
    CATEGORY ||--o{ BOOK_CATEGORY : "groups"

    COPY ||--o{ LOAN : "is lent in"
    LOAN ||--o| FINE : "may incur"
    LOAN ||--o{ LOAN_REMINDER : "triggers"

    USER {
        text id PK "Better Auth id"
        citext email UK "BR-07, case-insensitive"
        text name
        boolean email_verified "BR-05"
        text phone UK "BR-11, 11 digits"
        text national_id UK "BR-10, 14 digits"
        Role role "MEMBER | LIBRARIAN"
        Locale locale "ar (default) | en"
        int failed_login_count "P002-D9"
        timestamptz locked_until "nullable"
        timestamptz created_at
        timestamptz updated_at
    }
    SESSION {
        text id PK
        text user_id FK
        text token UK
        timestamptz expires_at "sliding 30 min"
        text ip_address
        text user_agent
    }
    ACCOUNT {
        text id PK
        text user_id FK
        text provider_id "credential"
        text account_id
        text password "scrypt hash"
    }
    VERIFICATION {
        text id PK
        text identifier
        text value "token"
        timestamptz expires_at "24h verify, 1h reset"
    }
    AUTH_RATE_LIMIT {
        text flow PK "e.g. login, register"
        text client_ip PK "IPv6 as /64, or unknown"
        timestamptz window_start
        int attempts "> 0"
    }
    NATIONAL_ID_CHANGE {
        uuid id PK
        text user_id FK "member changed"
        text changed_by_id FK "librarian"
        timestamptz changed_at
    }
    BOOK {
        uuid id PK
        text isbn UK "BR-08, normalised ISBN-13"
        text title
        text_array authors
        int publication_year "nullable"
        text description "nullable"
        text cover_url "nullable"
        text search_text "normalised, GIN trigram"
        timestamptz retired_at "nullable, soft delete"
        timestamptz created_at
        timestamptz updated_at
    }
    CATEGORY {
        uuid id PK
        citext name UK
    }
    BOOK_CATEGORY {
        uuid book_id PK, FK
        uuid category_id PK, FK
    }
    COPY {
        uuid id PK
        text code UK "desk copy ID, e.g. C-000123"
        uuid book_id FK
        timestamptz retired_at "nullable, soft delete"
        timestamptz created_at
    }
    LOAN {
        uuid id PK
        text member_id FK
        uuid copy_id FK
        LoanStatus status "ACTIVE | RETURNED"
        timestamptz borrowed_at
        date due_date "Cairo date, borrow + 14"
        timestamptz returned_at "nullable"
        text returned_by_id FK "nullable, librarian"
    }
    FINE {
        uuid id PK
        uuid loan_id FK, UK "one fine per loan"
        int late_days "> 0"
        int amount_egp "late_days x 5"
        FineStatus status "UNPAID | PAID"
        timestamptz created_at
        timestamptz paid_at "nullable"
        text paid_by_id FK "nullable, librarian"
    }
    LOAN_REMINDER {
        uuid id PK
        uuid loan_id FK
        ReminderKind kind "DUE_SOON | OVERDUE"
        date for_date "Cairo date"
        timestamptz sent_at "nullable until sent"
    }
```

## 3. Domains and tables

### 3.1 Users and authentication (P002, T500)

| Table | Owner | Purpose |
|-------|-------|---------|
| `user` | Better Auth + our `additionalFields` (T500-R5) | One row per person: members and librarians. |
| `session` | Better Auth | Logged-in sessions. Sliding 30-minute expiry (T500-R7). Deleted with the user (`ON DELETE CASCADE`). |
| `account` | Better Auth | The credential (email and password hash) for each user (T500-R9). `ON DELETE CASCADE`. |
| `verification` | Better Auth | Single-use password-reset tokens with expiry (T500-R4), with the user's ID in `value`. No foreign key; looked up by `identifier`. Email-verification links are signed, not stored. |
| `auth_rate_limit` | Ours | Attempts per auth flow and client IP (T510-R6). No foreign key: it counts attempts before any account is known. Old rows are deleted after 24 hours (T510-R9). |
| `national_id_change` | Ours | Audit trail when a librarian corrects a National ID: who, whose, when (P002-FR22). The old and new values are **not** copied here, so personal data isn't duplicated. |

Notes:
- Better Auth creates `text` IDs for its own tables. Our tables use `uuid` (`gen_random_uuid()`). Foreign keys to `user.id` are therefore `text`.
- The exact columns of `session`, `account` and `verification` follow the installed Better Auth version. Generate them with the Better Auth CLI into `schema.prisma`, then migrate (T400-R2). The diagram shows only the columns this design depends on. `session.ip_address` stays empty: address tracking is turned off, because nothing needs it.
- `user` is a reserved word in PostgreSQL. Prisma quotes it automatically, but raw SQL in repositories must write `"user"`.
- Phone and National ID are stored **normalised**: Arabic-Indic digits converted to 0-9, with spaces and dashes removed (P001-FR06). Zod does this before the data reaches a service (T800-R7), so the unique indexes compare like with like.
- Users are never deleted in v1. No PRD requires account deletion.

### 3.2 Books and catalogue (P003, P004, P007)

| Table | Purpose |
|-------|---------|
| `book` | A title in the catalogue. The ISBN is unique (BR-08). `retired_at` hides it from search (P003-FR12). |
| `category` | A genre, such as "Science". The name is unique and ignores letter case. |
| `book_category` | Many-to-many link between books and categories (P003-D8, T400-R12). Composite primary key `(book_id, category_id)`. |
| `copy` | One physical item. It belongs to exactly one book (BR-08). `code` is the human-readable copy ID used at the desk (P005-FR08, P006-FR01), generated from a sequence. |

Notes:
- **Authors** are a `text[]` on `book`. Only search and display need them (P003-FR02), and no PRD treats an author as an entity with its own page. A separate author table would add de-duplication work for no requirement.
- **ISBN** is stored as normalised ISBN-13: digits only, with ISBN-10 converted to ISBN-13 by the Zod schema. The same book can't then be entered twice under its ISBN-10 and ISBN-13 forms.
- **`search_text`** holds title, authors and ISBN, lower-cased and Arabic-normalised (أ/إ/آ→ا, ة→ه, ى→ي, diacritics removed; P003-D7). The **service** builds it with the same `normaliseForSearch()` function that is applied to the search term, and the repository writes it on every insert and update (T200-R10). A GIN `gin_trgm_ops` index makes partial matching fast enough for 50,000 books.
- **Availability** (BR-04, BR-08) is never stored:
  - *total copies* = copies of the book with `retired_at IS NULL`
  - *available copies* = total copies − copies with an active loan

### 3.3 Loans, fines and reminders (P005, P006)

| Table | Purpose |
|-------|---------|
| `loan` | A member borrowed a specific copy (P005-FR05). `ACTIVE` until a librarian records the return, then `RETURNED` (P006-FR02). |
| `fine` | Created **only** when a return is late (P006-FR03, P006-AC1). There is at most one fine per loan (`loan_id` unique). The amount is stored when the fine is created, so changing `FINE_PER_DAY` later never rewrites history. |
| `loan_reminder` | One row per reminder email sent: a loan, a kind and a Cairo date. It makes the daily cron job idempotent: "once per loan per day" (P006-FR12). |

Notes:
- **Overdue** isn't a stored status. It means `status = 'ACTIVE' AND due_date < today_cairo` (P005 loan lifecycle).
- **Fine so far** for a loan that is still out (P006-FR05) is worked out when displayed: `(today_cairo − due_date) × 5`. It isn't stored.
- `fine` has no `member_id`. The member is reached through `loan.member_id`, so there's only one source of truth for who owes the fine.
- `due_date` = the Cairo calendar date of `borrowed_at` + `LOAN_PERIOD_DAYS` (14). The service works this out and stores it, so the loan period can change later without moving existing due dates.

## 4. Constraints and indexes

### 4.1 Integrity constraints

| Constraint | Table | Enforces |
|------------|-------|----------|
| `UNIQUE (email)` on `citext` | `user` | BR-07: unique email, ignoring letter case (T200-R12) |
| `UNIQUE (phone)` | `user` | BR-11 |
| `UNIQUE (national_id)` | `user` | BR-10 |
| `CHECK (national_id ~ '^[0-9]{14}$')` | `user` | P002-D7 |
| `CHECK (phone ~ '^01[0125][0-9]{8}$')` | `user` | P002-D12 |
| `CHECK (failed_login_count >= 0)` | `user` | P002-D9 |
| `PRIMARY KEY (flow, client_ip)` | `auth_rate_limit` | One counter per flow and IP (T510-R6) |
| `CHECK (attempts > 0)` | `auth_rate_limit` | T200-R2 |
| `UNIQUE (isbn)` | `book` | BR-08 |
| `UNIQUE (code)` | `copy` | BR-08: unique copy ID |
| `CHECK (isbn ~ '^97[89][0-9]{10}$')` | `book` | BR-08: always the 13 digits |
| `CHECK (title <> '')`, `CHECK (authors IS NOT NULL AND cardinality(authors) > 0)`, `CHECK (publication_year >= 1000)` | `book` | P007-FR01 |
| `CHECK (cover_url LIKE 'https://%')` | `book` | P007-D8 |
| `CHECK (name <> '')` | `category` | T200-R2 |
| `CHECK (code ~ '^C-[0-9]{6,}$')` | `copy` | BR-08 |
| `UNIQUE (name)` on `citext` | `category` | No duplicate categories |
| **Partial unique index `loan_one_active_per_copy` on `loan (copy_id) WHERE returned_at IS NULL`** | `loan` | **A copy is on at most one active loan** (T200-R3, P005-FR09) |
| `CHECK ((status = 'RETURNED') = (returned_at IS NOT NULL))` | `loan` | Status and return date never disagree |
| `CHECK (returned_at IS NULL OR returned_by_id IS NOT NULL)` | `loan` | Every return records the librarian |
| `UNIQUE (loan_id)` | `fine` | One fine per loan; a return can't be fined twice (P006-FR04) |
| `CHECK (late_days > 0 AND amount_egp >= 0)` | `fine` | T200-R2 |
| `CHECK ((status = 'PAID') = (paid_at IS NOT NULL AND paid_by_id IS NOT NULL))` | `fine` | Paid fines always record who marked them and when (P006-FR08) |
| `UNIQUE (loan_id, kind, for_date)` | `loan_reminder` | At most one reminder of each kind per loan per day (P006-FR12) |
| Foreign keys `ON DELETE RESTRICT` | `copy`, `loan`, `fine`, `book_category`, `national_id_change`, `loan_reminder` | History can't be orphaned (T200-R7) |
| Foreign keys `ON DELETE CASCADE` | `session`, `account` | Better Auth defaults |

The partial index, the `CHECK` constraints, `citext` and `pg_trgm` can't be expressed in `schema.prisma`. They are added as **raw SQL inside Prisma migrations**, with a comment citing the rule (T400-R5).

### 4.2 Query indexes

| Index | Serves |
|-------|--------|
| `book USING GIN (search_text gin_trgm_ops) WHERE retired_at IS NULL` | Catalogue search (P003-FR02, under 1 s for 50,000 books) |
| `book (title)`, `book (created_at)` | Sorting by title A–Z or newest (P003-FR08) |
| `book_category (category_id, book_id)` | Category filter (P003-FR07); the primary key covers the reverse direction |
| `copy (book_id) WHERE retired_at IS NULL` | Copy counts and choosing a copy to lend |
| `copy (book_id)` | The librarian's list of every copy, retired ones included |
| `loan (member_id) WHERE returned_at IS NULL` | Active-loan count (BR-01), overdue check (BR-09), My Loans |
| `loan (due_date) WHERE returned_at IS NULL` | The daily reminder job (P006-FR10, FR11) |
| `loan (member_id, borrowed_at)` | Loan history |
| `fine (status) WHERE status = 'UNPAID'` | Unpaid-fine check (BR-09) and the librarian's unpaid list |
| `session (user_id)`, `account (user_id)` | Better Auth lookups |

## 5. Transactions

### 5.1 Why PostgreSQL transactions, and how we use them
Loans and fines are where data correctness matters most: a copy must never be lent twice, a member must never exceed 3 loans, and a fine must never be lost or counted twice. PostgreSQL gives us full **ACID** guarantees:

| Property | What it gives Mini Library |
|----------|---------------------------|
| **Atomicity** | A borrow either creates the loan after every check passes, or changes nothing. A return either closes the loan **and** records its fine, or does neither. |
| **Consistency** | Constraints (§4.1) are checked at commit. A bug in application code can't commit a second active loan for one copy, a negative fine or a duplicate ISBN. |
| **Isolation** | Concurrent requests (two members borrowing the last copy, or one member double-clicking Borrow) are serialised by **row locks**, so each one sees a consistent state. |
| **Durability** | Once a member sees "Borrowed — due 15 March", the loan survives a crash. Daily backups add off-server durability (T200-R11). |

**Isolation strategy** ([T210](../tdrs/T210-concurrency-row-locking.md)): **`READ COMMITTED` (the PostgreSQL default) with explicit row locks**. Locks are always taken in the order `user` → `book` → `copy` → `loan` (T210-R4).
- Locks are taken only on the rows that matter (the member, the copy). Unrelated borrows never block or abort each other.
- `SERIALIZABLE` would abort and retry far more often under load, and makes failures harder to reason about.
- Every critical invariant also has a **constraint behind it** (§4.1). If a lock is ever missed, the transaction fails instead of corrupting data.

**Mechanics** (T310-R4, R5):
- A **service** opens a transaction with `runInTransaction(async (tx) => …)` (`src/server/repositories/transaction.ts`). The helper wraps `db.$transaction`.
- **Repositories** receive `tx` and run every query on it. Locking queries (`SELECT … FOR UPDATE`) are raw SQL in repositories (T400-R5).
- **Retries:** the helper retries the whole transaction up to **3 times** on deadlock (`40P01`), serialization failure (`40001`) or a violation of `loan_one_active_per_copy`. The business checks therefore run again against fresh data.
- **"Today"** is worked out once per operation in the service as the Cairo calendar date and passed into repositories. It is never `CURRENT_DATE` in SQL, which would be the server's UTC date. This also lets tests fix the date.
- **No external I/O inside a transaction.** Emails (T600), ISBN lookups (P007-D5) and anything else that waits on the network happen **after commit**. Row locks are never held during a network call, and an email is never sent for a change that then rolled back.
- Transactions are short. The default Prisma interactive transaction timeout is kept, except for the CSV import (§5.4).

### 5.2 Transaction catalogue

| # | Operation | Domain | Service function | Transaction? | Concurrency control |
|---|-----------|--------|------------------|--------------|---------------------|
| T1 | Borrow a book | Loans | `loans.borrowBook` | **Yes** | Lock member row, then `FOR UPDATE SKIP LOCKED` on a copy; partial unique index as backstop |
| T2 | Record a return (with fine) | Loans | `loans.recordReturn` | **Yes** | Lock loan row; `fine.loan_id` unique |
| T3 | Mark a fine paid | Loans | `fines.markPaid` | Single statement | Conditional `UPDATE … WHERE status = 'UNPAID'` |
| T4 | Send daily reminders | Loans | `reminders.sendDaily` | One short transaction per reminder claim | `INSERT … ON CONFLICT DO NOTHING` |
| T5 | Add a book with copies and categories | Books | `books.createBook` | **Yes** | `isbn` unique |
| T6 | Add copies to a book | Books | `books.addCopies` | **Yes** | Lock book row (it must not be retired) |
| T7 | Retire a copy | Books | `books.retireCopy` | **Yes** | Lock copy row, then check for an active loan |
| T8 | Retire a book | Books | `books.retireBook` | **Yes** | Lock book and its copies, then check for active loans |
| T9 | CSV import | Books | `books.importCsv` | **Yes** (one transaction) | `isbn` unique, `ON CONFLICT` |
| T10 | Register | Users | `auth.register` | Better Auth adapter | Unique indexes on email, phone, National ID |
| T11 | Failed or successful login (lockout) | Users | `auth.signIn` | Single statement | Atomic `UPDATE … SET failed_login_count = failed_login_count + 1` |
| T12 | Restore a retired book | Books | `books.restoreBook` | Single statement | Conditional `UPDATE … WHERE retired_at IS NOT NULL` |
| T12 | Change phone or email | Users | `users.updateContact` | Single statement | Unique indexes |
| T13 | Librarian corrects a National ID | Users | `users.changeNationalId` | **Yes** | Unique index; audit row in the same transaction |
| T14 | Count an auth attempt (rate limit) | Users | Called inside the `auth.*` functions | Single statement | Atomic `INSERT … ON CONFLICT DO UPDATE … RETURNING` |

### 5.3 Loans

#### T1 — Borrow a book (P005-FR02–FR09, BR-01, BR-04, BR-05, BR-09)
The member chooses a **book**, and the system chooses the **copy** (P005-FR06).

```sql
BEGIN;  -- READ COMMITTED

-- 1. Serialise all borrows by this member (P005-AC7, T200-R4).
SELECT id, email_verified FROM "user" WHERE id = $member FOR UPDATE;
--    not verified                          → ROLLBACK, "loans.emailNotVerified"   (BR-05)

-- 2. Eligibility, read under the member lock.
SELECT EXISTS (SELECT 1 FROM loan
               WHERE member_id = $member AND returned_at IS NULL
                 AND due_date < $today_cairo);            -- overdue → "loans.overdue"     (BR-09)
SELECT EXISTS (SELECT 1 FROM fine f JOIN loan l ON l.id = f.loan_id
               WHERE l.member_id = $member AND f.status = 'UNPAID');
                                                          -- unpaid  → "loans.unpaidFine"  (BR-09)
SELECT count(*) FROM loan
 WHERE member_id = $member AND returned_at IS NULL;       -- >= 3    → "loans.limitReached" (BR-01)

-- 3. Pick and lock one available copy. Copies locked by a concurrent borrower are skipped.
SELECT c.id FROM copy c JOIN book b ON b.id = c.book_id
 WHERE c.book_id = $book AND c.retired_at IS NULL AND b.retired_at IS NULL
   AND NOT EXISTS (SELECT 1 FROM loan l WHERE l.copy_id = c.id AND l.returned_at IS NULL)
 ORDER BY c.created_at
 LIMIT 1
 FOR UPDATE OF c SKIP LOCKED;
--    no row → ROLLBACK, "loans.copyUnavailable"  (P005-FR04, BR-04)

-- 4. Create the loan.
INSERT INTO loan (member_id, copy_id, status, borrowed_at, due_date)
VALUES ($member, $copy, 'ACTIVE', now(), $today_cairo + 14);

COMMIT;
```

How this meets each concurrency requirement:
- **Same member, two requests at once (P005-AC7).** The second request waits on the member lock in step 1. When it continues, it sees the first loan and the count check is correct.
- **Two members, one last copy (P005-AC6).** The first locks the copy. The second's `SKIP LOCKED` passes over it, finds nothing, and returns "Sorry, the last copy was just borrowed."
- **Backstop.** In a rare timing case, a copy whose loan was committed just after this statement's snapshot can still be returned by step 3. The insert in step 4 then violates `loan_one_active_per_copy`, the helper retries the whole transaction, and the retry sees the loan.
- **Borrow and retire at the same time.** Both lock the copy row (T7), so one waits for the other.
- **Borrow while a librarian records a return.** Ending a loan and creating its fine happen in one transaction (T2), so a borrow sees either the overdue loan or the unpaid fine. Either one blocks it (BR-09).

After commit: the action calls `revalidatePath` so availability counts update straight away (P003 non-functional requirement).

#### T2 — Record a return (P006-FR01–FR04, BR-03)

```sql
BEGIN;
SELECT id, due_date, returned_at FROM loan
 WHERE id = $loan                -- or: copy_id = $copy AND returned_at IS NULL (lookup by copy ID)
 FOR UPDATE;
--   already returned → ROLLBACK, "returns.alreadyReturned"  (P006-FR04)

UPDATE loan SET status = 'RETURNED', returned_at = now(), returned_by_id = $librarian
 WHERE id = $loan;

-- late_days = max(0, $today_cairo − due_date), worked out in the service (BR-03)
-- only when late_days > 0:
INSERT INTO fine (loan_id, late_days, amount_egp, status)
VALUES ($loan, $late_days, $late_days * 5, 'UNPAID');
COMMIT;
```

- Closing the loan and creating its fine are **atomic**: no returned-but-unfined loan, and no fine without a return.
- A double-click from the librarian waits on the loan lock, then sees `returned_at` set and is rejected. `UNIQUE (loan_id)` on `fine` is the backstop.
- The copy becomes available as soon as this commits, because availability is derived (§3.2). There is no copy row to update.

#### T3 — Mark a fine paid (P006-FR08)
One atomic statement. No explicit transaction is needed:

```sql
UPDATE fine SET status = 'PAID', paid_at = now(), paid_by_id = $librarian
 WHERE id = $fine AND status = 'UNPAID';
-- 0 rows updated → "fines.alreadyPaid" (or not found)
```

Lifting the borrowing block (BR-09) needs no extra write, because T1 reads unpaid fines live.

#### T4 — Daily reminders (P006-FR10–FR13, T300-R13)
The cron script (`scripts/send-reminders.ts`, 09:00 Cairo time) calls the service. **Email is never sent inside a transaction**, so each reminder is first *claimed* and then sent:

1. Select active loans that are due in 2 days (`due_date = today + 2`) or overdue (`due_date < today`), for members with a verified email.
2. For each one, **claim** it: `INSERT INTO loan_reminder (loan_id, kind, for_date) VALUES (…) ON CONFLICT DO NOTHING RETURNING id`. If no row comes back, it has already been claimed today, so skip it. This keeps reminders once per loan per day even if the job runs twice.
3. Send the email (T600), then `UPDATE loan_reminder SET sent_at = now()`.
4. If sending fails, delete the claim row so a later run can retry it.

Returned loans fall out of step 1 automatically (P006-FR13).

### 5.4 Books and catalogue

#### T5 — Add a book (P007-FR01–FR03)
One transaction: insert `book` (with `search_text`, `ON CONFLICT (isbn) DO NOTHING`), upsert each `category` by name (`ON CONFLICT (name) DO NOTHING`), insert the `book_category` rows, then insert N `copy` rows.
If the ISBN is taken, nothing is inserted and the service returns `"books.isbnExists"` (P007-FR02), or `"books.isbnRetired"` with an offer to restore the book if it is retired (P007-FR17). The unique index guarantees this when two librarians save the same ISBN at once, so there is no pre-check.
Categories are inserted in name order, so two librarians adding the same new ones can't deadlock. The database gives each copy its `code` with `next_copy_code()`, from a sequence, so an ID is never reused. Gaps are normal.
The ISBN auto-fill lookup (P007-FR08) happens **before** this transaction, while the librarian is reviewing the form, never inside it.

#### T6 — Add copies (P007-FR03)
Lock the `book` row (`FOR UPDATE`), reject the request if it is retired, then insert N `copy` rows. The lock stops copies being added to a book that is being retired at the same moment.

#### T7 — Retire a copy (P007-FR05)

```sql
BEGIN;
SELECT id FROM copy WHERE id = $copy AND retired_at IS NULL FOR UPDATE;
SELECT EXISTS (SELECT 1 FROM loan WHERE copy_id = $copy AND returned_at IS NULL);
--   on loan → ROLLBACK, "books.copyOnLoan"  (P007-AC6)
UPDATE copy SET retired_at = now() WHERE id = $copy;
COMMIT;
```

T1 locks the same copy row before lending it, so a borrow and a retire of the same copy run one after the other. The second always sees the first one's result.

#### T8 — Retire a book (P007-FR06)
Lock the `book` row, then all of its copy rows (`FOR UPDATE`, in `id` order to avoid deadlocks). Reject if any copy has an active loan. Otherwise set `retired_at` on the book and on all of its copies in the same transaction.

#### T12 — Restore a book (P007-FR17)
One conditional statement clears `retired_at` on the book, so no lock is needed (T210-R5). Its copies stay retired (P007-D9). If no row changes, the book isn't retired or doesn't exist.

#### T9 — CSV import (P007-FR11–FR16, T800-R9)
- **Before the transaction:** the whole file is parsed and every row validated with the Zod row schema. The preview (P007-FR12) is built from that result. The preview is not stored in the database: on **Confirm**, the file is parsed and validated again, so the import never trusts data saved earlier.
- **One transaction for all valid rows.** The file is capped at 10,000 rows (P007-D7), which is small enough for a single transaction. Inside it:
  - New ISBN: insert the book (`ON CONFLICT (isbn) DO NOTHING`), its categories and copies.
  - Existing ISBN, or a conflict from a concurrent insert: **only add copies**. The book's details are never changed (P007-D6, FR16).
  - Inserts run in chunks of about 1,000 rows. This transaction gets a longer timeout (for example 60 s).
- Either every valid row is imported or none is. If the transaction fails, the librarian can rerun the same file without creating duplicates.

### 5.5 Users and authentication

#### T10 — Register (P002-FR01–FR06)
Better Auth's `signUpEmail` creates the `user` and `account` rows through its Prisma adapter (T500). Uniqueness of email, phone and National ID is **guaranteed by the unique indexes**. Better Auth hides which index refused a row, so the service looks up all three before sign-up, and again if sign-up fails, to return the right field errors (`"auth.emailExists"`, `"auth.phoneExists"`, `"auth.nationalIdExists"`; P002-AC2, AC3, AC9). The verification email is sent after the rows are committed.

#### T11 — Login lockout (P002-D9, P002-D16, T510-R3)
The failure counter is changed with **single atomic statements**, so two concurrent wrong-password attempts can never both read 4 and write 5:

```sql
-- on failure; changes nothing while the account is locked
UPDATE "user"
   SET failed_login_count = CASE WHEN locked_until IS NOT NULL THEN 1   -- lock expired: start again
                                 ELSE failed_login_count + 1 END,
       locked_until = CASE WHEN locked_until IS NULL AND failed_login_count + 1 >= 5
                           THEN now() + interval '15 minutes' END
 WHERE id = $user AND (locked_until IS NULL OR locked_until <= now())
RETURNING locked_until IS NOT NULL AS locked;   -- true: this failure locked it

-- on success
UPDATE "user" SET failed_login_count = 0, locked_until = NULL WHERE id = $user;
```

#### T12 — Change phone or email (P002-FR20, FR21)
A single `UPDATE`. A unique violation maps to the field error. Changing the email also sets `email_verified = false` in the **same statement**, so the member can never borrow with an unverified address (BR-05, P002-AC10).

#### T13 — Librarian corrects a National ID (P002-FR22)
One transaction: `UPDATE "user" SET national_id = …` and `INSERT INTO national_id_change (user_id, changed_by_id, changed_at)`. The change and its audit row commit together or not at all.

#### T14 — Count an auth attempt (T510-R4–R9)
The auth service runs this before it looks up the account. One atomic statement either starts a new window or adds to the current one:

```sql
INSERT INTO auth_rate_limit AS r (flow, client_ip, window_start, attempts)
VALUES ($flow, $client_ip, now(), 1)
ON CONFLICT (flow, client_ip) DO UPDATE
   SET attempts     = CASE WHEN r.window_start <= now() - $window::interval
                           THEN 1 ELSE r.attempts + 1 END,
       window_start = CASE WHEN r.window_start <= now() - $window::interval
                           THEN now() ELSE r.window_start END
RETURNING attempts;
-- attempts > limit → "auth.tooManyAttempts"
```

It commits on its own, so the attempt still counts if the login or registration then fails. Rows with a `window_start` older than 24 hours are deleted in a separate statement that skips locked rows.

## 6. Mapping to Prisma

| Concern | Prisma |
|---------|--------|
| Model and table names | Singular PascalCase models mapped to snake_case with `@@map` and `@map`: `Book` → `book`, `BookCategory` → `book_category`, `LoanReminder` → `loan_reminder` (T400-R9) |
| Enums | `Role`, `Locale`, `LoanStatus`, `FineStatus`, `ReminderKind` (T400-R7) |
| Money | `Int` (`amountEgp`) |
| Moments | `DateTime @db.Timestamptz` |
| Calendar dates | `DateTime @db.Date` (`dueDate`, `forDate`) |
| Case-insensitive text | `String @db.Citext` (`email`, `category.name`), with the `citext` extension enabled in a migration |
| Authors | `String[]` |
| Partial and trigram indexes, `CHECK`s | Raw SQL in the migration, with a comment citing the rule (T400-R5) |
| Row locks (`FOR UPDATE`, `SKIP LOCKED`) | `tx.$queryRaw` inside repositories only (T310-R2), always parameterised |
| Transactions | `runInTransaction` → `db.$transaction(fn, { isolationLevel: ReadCommitted })` with retry (§5.1) |

### Repositories by domain (T310-R11)

| Repository | Tables | Notable functions |
|------------|--------|-------------------|
| `repositories/users.ts` | `user`, `national_id_change` | `lockMemberForUpdate`, `recordFailedLogin`, `resetFailedLogins`, `updateContact`, `changeNationalId` |
| `repositories/auth-rate-limit.ts` | `auth_rate_limit` | `countAttempt`, `deleteExpiredAttempts` |
| `repositories/books.ts` | `book`, `category`, `book_category` | `searchBooks`, `findBookWithAvailability`, `createBook`, `lockBookForUpdate`, `retireBook` |
| `repositories/copies.ts` | `copy` | `pickAvailableCopyForUpdate`, `lockCopyForUpdate`, `createCopies`, `retireCopy`, `hasActiveLoan` |
| `repositories/loans.ts` | `loan` | `countActiveLoans`, `hasOverdueLoan`, `createLoan`, `lockLoanForUpdate`, `markReturned`, `findLoansForReminders` |
| `repositories/fines.ts` | `fine` | `hasUnpaidFine`, `createFine`, `markPaid`, `sumUnpaidByMember` |
| `repositories/reminders.ts` | `loan_reminder` | `claimReminder`, `markSent`, `releaseClaim` |

Better Auth's own tables (`session`, `account`, `verification`) are read and written only by Better Auth's adapter (T310-R2).

## 7. Testing the transactional rules
Tests run against the real PostgreSQL test database (T400-R11), never a mocked Prisma Client:
- **Concurrency tests** start two borrows with `Promise.all` and check that exactly one succeeds: same member with 2 loans (P005-AC7), and two members competing for the last copy (P005-AC6).
- **Constraint tests** insert a second active loan for a copy directly through the repository and expect `loan_one_active_per_copy` to reject it.
- **Atomicity tests** make the fine insert in T2 fail and check that the loan is still `ACTIVE`.
- **Date tests** pass a fixed `today_cairo` to cover the BR-03 table and the Cairo midnight boundary.
