# Quickstart: Catalogue Management

How to check that this feature works. Addresses and messages are in [contracts/pages-and-actions.md](./contracts/pages-and-actions.md).

## Set up

Docker must be running, and the `LIBRARIAN_*` values must be filled in in `.env`.

```bash
pnpm install
pnpm services:up
pnpm db:migrate
pnpm db:seed
pnpm db:seed:sample
pnpm dev
```

Log in as the librarian at http://localhost:3000/en/login. Also register a second account to use as a member.

## Automated checks

```bash
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm test:db
pnpm test:e2e
```

`test:db` erases `mini_library_test`. It must cover 20 simultaneous adds of one ISBN (SC-002) and a borrow racing a retire of the same copy (SC-003).

## Manual scenarios

Do each in Arabic and English.

| # | Do | Expect | Covers |
|---|----|--------|--------|
| 1 | Add a book with 3 copies, typing the ISBN in Arabic-Indic digits. Time it | Book page with 3 different copy IDs; under 2 minutes | US1, SC-001 |
| 2 | Add it again with the ISBN-10 form or with dashes | "Already in the catalogue" on the ISBN field; other values kept | P007-AC2 |
| 3 | Open `/en/manage/books` as a visitor, then as a member | Login; then the not-found page. No **Manage books** link | P007-AC7 |
| 4 | Search for أحمد and then احمد; for part of a title; for an ISBN with dashes | The same books for both spellings; matches each time | US3 |
| 5 | Edit the title and categories, adding a new category | Shown on the page and in the list | US3 |
| 6 | Add 2 copies, then try 0 and 101 | 5 copies; then an error on the field | US4 |
| 7 | Put a copy on loan with the command below, then retire the copy and the book | Both refused, with the reason | P007-AC6 |
| 8 | End the loan, then retire the book | The book and all copies are retired; it leaves the list unless retired books are shown | US5 |
| 9 | Add a book with the same ISBN and accept the offer | The book is back with its old details and 0 copies; new copies get new IDs | P007-AC8 |
| 10 | Give a cover address that has no image | Placeholder; the page still works | FR-007 |
| 11 | Turn JavaScript off; add, edit and retire a book | All work | T300-R9 |
| 12 | Run `pnpm db:seed:sample` again | Nothing is added twice | FR-022 |

Nothing in the app creates loans until phase 05, so scenario 7 needs one made by hand. Put the copy ID and the member's email in this command:

```bash
docker compose exec db psql -U mini_library -d mini_library -c "INSERT INTO loan (member_id, copy_id, due_date) SELECT u.id, c.id, current_date + 14 FROM \"user\" u, copy c WHERE u.email = 'MEMBER_EMAIL' AND c.code = 'COPY_ID'"
```

To end it in scenario 8, delete that test loan:

```bash
docker compose exec db psql -U mini_library -d mini_library -c "DELETE FROM loan WHERE copy_id = (SELECT id FROM copy WHERE code = 'COPY_ID')"
```

## Before accepting the feature

- An Arabic reader has reviewed the new Arabic text.
- Every new screen passes a keyboard check at 360 px and at desktop width.
