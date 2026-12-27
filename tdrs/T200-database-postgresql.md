# T200 — Database: PostgreSQL

| Field | Value |
|-------|-------|
| Status | Accepted |
| Date | 2026-12-23 |
| Deciders | Project owner |
| Supersedes | — |
| Related | T210, T400, T700, P002, P003, P005, P006, P007 |

## Context
The data is relational: members, books, copies, loans and fines, with strict rules between them.
- At most 3 active loans, and no copy given to two loans, even under concurrent requests (BR-01, P005-FR09).
- Email and National ID must be unique (BR-07, BR-10), and ISBN must be unique (BR-08).
- Money is stored as whole numbers (P006-FR09). Day boundaries use Africa/Cairo time (P006-D5).
- Search over title, author and ISBN must handle Arabic text and return in under 1 second for 50,000 books (P003).

## Decision
**PostgreSQL** is the system's single database. It holds all application data.

## Rules
| ID | Rule |
|----|------|
| T200-R1 | Use one PostgreSQL database per environment (dev, test, prod). No other datastore holds the main data. |
| T200-R2 | Business invariants are also enforced in the database where possible: `UNIQUE` (email ignoring letter case, National ID, ISBN, copy ID), `NOT NULL`, foreign keys, and `CHECK` constraints (for example `fine_amount >= 0`). |
| T200-R3 | A copy can be on at most one active loan. This is enforced with a **partial unique index** on `loan(copy_id) WHERE returned_at IS NULL`. |
| T200-R4 | The borrow operation runs in a **single transaction** that locks the member's row (`SELECT … FOR UPDATE`) or uses `SERIALIZABLE` isolation. Two simultaneous borrows can then never break BR-01 (P005-AC7). |
| T200-R5 | Timestamps are stored as `timestamptz` (UTC). Calendar-day calculations for due dates and fines are done in **Africa/Cairo** time. |
| T200-R6 | Money is stored as `integer` EGP (P006-FR09). Never use `float` or `real`. |
| T200-R7 | Retired books and copies are soft-deleted with a `retired_at` column and are never physically deleted (P007-D4). |
| T200-R8 | Schema changes are made only through migrations (see T400). |
| T200-R9 | Use the **latest stable PostgreSQL major** at project start, pinned to that major in Docker (`postgres:<major>`). Changing majors needs a new TDR. |
| T200-R10 | Catalogue search uses the **`pg_trgm`** extension with GIN trigram indexes on a **normalised search column**. The column holds title, authors and ISBN, lower-cased, with Arabic letter variants unified and diacritics removed (P003-D7). It is kept up to date by the application on write, or by a generated column or trigger. The search term is normalised the same way. |
| T200-R11 | **Daily backups** with `pg_dump`, kept for **7 days**, stored outside the database server (T700). A restore is tested at least once before go-live. |
| T200-R12 | Uniqueness of email, phone (BR-11), National ID and ISBN is enforced with unique indexes. Email uniqueness ignores letter case (`citext` or a unique index on `lower(email)`). |

## Alternatives considered
| Option | Why not chosen |
|--------|----------------|
| MySQL / MariaDB | Workable, but PostgreSQL has better partial indexes, stricter transactions, and extensions such as `pg_trgm` and `unaccent` for search. |
| MongoDB | The data is relational and needs multi-row transactional rules. A document store fits poorly. |
| SQLite | Too weak for concurrent writes in production. |

## Consequences
**Positive**
- Strong transactions and constraints protect the key rules (loan limit, one loan per copy) even if application code has a bug.
- Trigram search (`pg_trgm`) can meet P003's partial-match and speed needs without a separate search engine.

**Negative / trade-offs**
- PostgreSQL must be run and backed up, or a managed service used.
- Some features (partial indexes, extensions) go beyond what the ORM models directly and need raw SQL in migrations (see T400-R5).

## Open points
All resolved (2026-12-23):

| ID | Point | Resolution |
|----|-------|-----------|
| T200-Q1 | PostgreSQL version | Latest stable major → T200-R9 |
| T200-Q2 | Hosting | Docker Compose on our own server → **T700** |
| T200-Q3 | Arabic-aware search | `pg_trgm` + normalised column → T200-R10 |
| T200-Q4 | Backups | Daily, kept 7 days → T200-R11 |

## Change history
| Date | Change |
|------|--------|
| 2026-12-23 | Created and accepted. |
| 2026-12-23 | Open points resolved: version (R9), search (R10), backups (R11); unique phone added (R12); hosting in T700. |
| 2026-12-23 | R4: the choice between row locking and `SERIALIZABLE` is made in T210 (row locking at `READ COMMITTED`). |
| 2026-12-27 | R9: the version choice is superseded by T410 (PostgreSQL 18). |
