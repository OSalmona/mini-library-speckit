# Phase 08 — ISBN Auto-fill and CSV Import

| Field | Value |
|-------|-------|
| Depends on | 03 |
| PRD | [P007](../prds/P007-catalogue-management.md), auto-fill and import |
| TDRs | T300, T310, T800-R9 |

## Goal
A librarian catalogues a book from its ISBN, and loads an existing collection from one CSV file.

## In scope
- **P007-FR08–FR10**: look up Open Library, then Google Books; review before saving; fall back to manual entry.
- **P007-FR11–FR16**: CSV template, validation and preview, confirm, error report, Arabic text, 10,000-row limit.

These are two independent user stories. If the phase feels large, build and merge auto-fill first.

## Not in this phase
- Changing the details of existing books through CSV (P007-D6 forbids it).

## Acceptance
P007-AC3, AC4, AC5. Also: a 10,000-row file imports successfully, and 10,001 rows are rejected.

## Questions to settle first
- Is a CSV row valid if its ISBN already exists but its title is missing?

## Planning notes
- Server Actions limit the request body size. Check the current limit in the Next.js docs against a 10,000-row file.
- The template and error report are downloads, but Route Handlers aren't allowed (T300-R2). Use a static file for the template, and build the report in the browser from the action's result.
- Escape cells that start with `=`, `+`, `-` or `@` in the error report, so a spreadsheet doesn't run them as formulas.
- Decide how the same new ISBN appearing twice in one file is handled.
- Give external lookups a timeout, and never call them inside a transaction (T210-R9). Tests must not call the real services.
- Database design: `Engineering/database.md` T9.

## Prompts

```text
/speckit-specify Phase 08 ISBN Auto-fill and CSV Import, from phases/08-isbn-and-csv-import.md and prds/P007-catalogue-management.md. Cover P007-FR08 to P007-FR16 as two independent user stories: filling in book details from an ISBN, and bulk import with preview and error report. Inherit the acceptance criteria listed in the phase file and cite IDs. Exclude everything under "Not in this phase".
```

```text
/speckit-plan Follow phases/08-isbn-and-csv-import.md, T210, T300, T310 and T800 in tdrs/, and Engineering/database.md (section 5.4 T9) as fixed technical context.
```
