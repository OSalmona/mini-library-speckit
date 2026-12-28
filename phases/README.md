# Mini Library — Delivery Phases

The build order for Mini Library. Each phase is **one Spec Kit feature**: one `/speckit-specify` run, one folder in `specs/`, one branch and one pull request.

These files only decide **order and grouping**. Requirements stay in [`../prds/`](../prds/README.md), technical decisions in [`../tdrs/`](../tdrs/README.md), and the design in [`../Engineering/`](../Engineering/README.md). Phases reference them by ID and never redefine them. If a phase file disagrees with a PRD or TDR, the PRD or TDR wins.

## Phases

| # | Phase | Delivers | Requirements | Depends on | Status |
|---|-------|----------|--------------|------------|--------|
| 01 | [Foundation](01-foundation.md) | Bilingual app shell, database, tests and CI | P001 | — | Not started |
| 02 | [Authentication](02-authentication.md) | Register, verify email, log in, reset password | P002-FR01–FR19 | 01 | In progress |
| 03 | [Catalogue management](03-catalogue-management.md) | Librarians add, edit and retire books and copies | P007-FR01–FR07 | 02 | Not started |
| 04 | [Search and book details](04-search-and-book-details.md) | Anyone finds a book and sees its availability | P003, P004-FR01–FR02 | 03 | Not started |
| 05 | [Borrowing](05-borrowing.md) | Members borrow within the rules; My Loans | P004-FR03–FR07, P005, P006-FR05 | 04 | Not started |
| 06 | [Returns and fines](06-returns-and-fines.md) | Librarians record returns and payments; My Fines | P006-FR01–FR04, FR06–FR09 | 05 | Not started |
| 07 | [Email reminders](07-email-reminders.md) | Daily due-soon and overdue emails | P006-FR10–FR13 | 05 | Not started |
| 08 | [ISBN auto-fill and CSV import](08-isbn-and-csv-import.md) | Fast cataloguing and bulk loading | P007-FR08–FR16 | 03 | Not started |
| 09 | [Profile and National ID](09-profile-and-national-id.md) | Members edit contact details; librarians correct National IDs | P002-FR20–FR22 | 05 | Not started |
| 10 | [Go-live](10-go-live.md) | Production stack, deployment, backups | T700, T200-R11 | 01–09 | Not started |

```
01 Foundation ─► 02 Auth ─► 03 Catalogue mgmt ─► 04 Search ─► 05 Borrowing ─┬─► 06 Returns & fines ─┐
                                   │                                        ├─► 07 Reminders ───────┤
                                   │                                        └─► 09 Profile ─────────┼─► 10 Go-live
                                   └─► 08 ISBN & CSV import ────────────────────────────────────────┘
```

- **After phase 06** the core loop works end to end: find, borrow, return, pay.
- **Phases 06–09** can be reordered as long as each one's dependencies are done.

## How to run a phase

The constitution already exists (v1.1.0), so `/speckit-constitution` isn't needed. For each phase:

1. Create a branch, for example `git switch -c 02-authentication`. No Spec Kit git hook is configured here, so it won't create one.
2. Settle the phase's **Questions to settle first**. Record each answer in the PRD or TDR that owns it.
3. Run the commands in order:

| Step | Command | Input |
|------|---------|-------|
| Specify | `/speckit-specify` | The prompt in the phase file |
| Clarify | `/speckit-clarify` | Any question still open |
| Plan | `/speckit-plan` | The prompt in the phase file |
| Tasks | `/speckit-tasks` | — |
| Analyze | `/speckit-analyze` | — (fix findings before implementing) |
| Implement | `/speckit-implement` | — |
| Converge | `/speckit-converge` | — (adds any unbuilt work to `tasks.md`; if it does, implement again) |

4. Open a pull request, then update **Status** above: `Not started` → `In progress` → `Done`.

Finish a phase before specifying the next, so each plan is based on code that exists.

## Done, for every phase

- Every acceptance criterion listed in the phase file is verified.
- Each business rule has service tests against real PostgreSQL, and each Server Action is tested for authorisation, invalid input and result shape (Constitution VI).
- Key flows have end-to-end tests in Arabic and English.
- Screens are checked in both languages and at 360 px width (Constitution V).
- Lint, typecheck and tests pass in CI.

## Questions for the project owner

The PRDs and TDRs don't answer these. Constitution I says to raise such gaps rather than settle them in code.

| # | Question | Needed by |
|---|----------|-----------|
| 1 | ~~Does a successful password reset also clear a login lock?~~ Yes → P002-D17 | 02 |
| 2 | Is a cover image an uploaded file or a URL? The database design has only `cover_url`, and no TDR covers file storage. | 03 |
| 3 | What does the page of a **retired book** show when opened by direct link: not found, or details with "No copies available"? | 04 |
| 4 | How does a librarian find a member (by name, email, phone or National ID)? P006-FR01 and P002-FR22 need this, but no PRD defines it. | 06 |
| 5 | Is a CSV row valid if its ISBN already exists but its title is missing? P007-FR16 ignores the other columns; P007-AC4 treats a missing title as an error. | 08 |

All seven PRDs also still have status `Draft`. Consider moving each to `Approved` before its phase starts.
