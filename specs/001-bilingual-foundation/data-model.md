# Data Model: Bilingual Foundation

This phase adds **no database tables**. Each later phase adds its own (spec, Out of Scope).

## Database migration

`enable_extensions` runs `CREATE EXTENSION IF NOT EXISTS` for:

| Extension | Used later for | Source |
|-----------|----------------|--------|
| `citext` | Email and category names that ignore letter case | T200-R12 |
| `pg_trgm` | Catalogue search | T200-R10 |

It is raw SQL inside a Prisma migration, with a comment citing the rule (T400-R5).

## Language preference

Held in the visitor's browser, not in the database.

| Attribute | Value |
|-----------|-------|
| Cookie | `NEXT_LOCALE` |
| Allowed values | `ar`, `en`; anything else counts as missing |
| Lifetime | 1 year from the last switch |
| Written by | `setLocaleAction` only |
| Read by | `src/proxy.ts` only |

| State | Event | Next state |
|-------|-------|------------|
| None | Opens any address | None (Arabic is used where the address names no language) |
| None, `ar` or `en` | Uses the switcher to choose X | X |
| `ar` or `en` | Opens a link in the other language | Unchanged |
| `ar` or `en` | Cookie cleared, expired or invalid | None |

Phase 02 adds the preference to the account (T110-R8).

## Shared types

`ActionResult`, `FieldErrors` and `SendEmailResult` are defined in [contracts/shared-modules.md](./contracts/shared-modules.md).
