# T410 — Versions: Prisma 7 and PostgreSQL 18

| Field | Value |
|-------|-------|
| Status | Accepted |
| Date | 2026-12-27 |
| Deciders | Project owner |
| Supersedes | T400-R10 (version choice only); T200-R9 (version choice only) |
| Related | T200, T310, T400, T500, T700 |

## Context
T400-R10 and T200-R9 say to use the latest stable major at project start. Two recent releases make that unsafe:
- **Prisma 8** (22 December 2026) doesn't read `schema.prisma` and has no `generate` or `migrate dev` command. T400-R1 and T400-R2 require both. Better Auth 1.7 (T500) declares support for Prisma 5 to 7 only.
- **PostgreSQL 19** (19 November 2026) isn't in Prisma 7's list of supported databases, which ends at 18.

## Decision
Use **Prisma 7** and **PostgreSQL 18**. The project owner chose both on 2026-12-27.

## Rules
| ID | Rule |
|----|------|
| T410-R1 | `prisma`, `@prisma/client` and `@prisma/adapter-pg` are pinned to major 7 (`^7`) and kept on the same version. |
| T410-R2 | PostgreSQL is pinned to major 18 (`postgres:18`) in local development, CI and production. |
| T410-R3 | Moving to another major of either needs a new TDR, as T400-R10 and T200-R9 already say. |

## Alternatives considered
| Option | Why not chosen |
|--------|----------------|
| Prisma 8 | Needs T400 and T310 rewritten, and Better Auth doesn't declare support for it. |
| PostgreSQL 19 with Prisma 7 | Probably works, but isn't documented as supported and is still at its first release. |

## Consequences
**Positive**
- Every other rule in T200, T310, T400 and T500 stands unchanged.

**Negative / trade-offs**
- Prisma 7 gets fixes only until 22 June 2028, so a move to a later major must be planned before then.
- PostgreSQL 18 is supported until 14 November 2030.

## Open points
None.

## Change history
| Date | Change |
|------|--------|
| 2026-12-27 | Created from the project owner's version choices during phase 01 planning. |
| 2026-12-27 | Accepted by the project owner. |
