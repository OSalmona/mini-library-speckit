# T100 — Framework: Next.js 16

| Field | Value |
|-------|-------|
| Status | Accepted |
| Date | 2026-12-23 |
| Deciders | Project owner |
| Supersedes | — |
| Related | T110, T300, T400, T700, P001 |

## Context
Mini Library is a responsive web app (P001-D5) with public catalogue pages (P002-D3), member pages (P005, P006), librarian pages (P007), and a bilingual English/Arabic UI with right-to-left support (P001-D6). We need one framework for both the UI and the server-side logic.

## Decision
The application is built on **Next.js 16**, the latest major version when the project starts, using the **App Router**.
The project is created with the official scaffolding tool (`create-next-app`), using its recommended defaults: **TypeScript**, **ESLint**, **App Router**, **Turbopack**, and the `src/` directory and `@/*` import alias. Choose **Tailwind CSS** when asked. The UI and i18n stack is decided in T110. Run it with **pnpm**, the package manager:

```bash
pnpm create next-app@latest mini-library
```

## Rules
| ID | Rule |
|----|------|
| T100-R1 | Use the **App Router** (`app/`) only. Never use the Pages Router (`pages/`). |
| T100-R2 | Use **TypeScript** everywhere, in strict mode. |
| T100-R3 | Components are **Server Components by default**. Add `"use client"` only for interactive parts such as forms with live validation or toggles. |
| T100-R4 | Data for pages is read on the server, in Server Components (see T300 and T400). |
| T100-R5 | Pin the exact Next.js major version (`16.x`) in `package.json`. A major upgrade needs a new TDR. |
| T100-R6 | Use the Node.js LTS version supported by Next.js 16, and record it in `.nvmrc` and `package.json` `engines`. |
| T100-R7 | Locale lives in the URL (`/en/...`, `/ar/...`). The `<html>` tag sets `lang` and `dir="rtl"` for Arabic (P001-FR01, P001-FR02). |
| T100-R8 | The package manager is **pnpm**. Commit `pnpm-lock.yaml`; never commit `package-lock.json` or `yarn.lock`. Set `packageManager` in `package.json`. |
| T100-R9 | Production builds use `output: "standalone"` for the Docker image (T700). |

## Alternatives considered
| Option | Why not chosen |
|--------|----------------|
| React SPA (Vite) + separate backend (Express/NestJS) | Two codebases and two deployments. Public catalogue pages would also need extra SSR work for SEO and speed. |
| Remix / React Router 7 | A good fit, but the team chose Next.js for its ecosystem and Server Actions (T300). |
| Next.js 15 | Older. Starting on the current major version avoids an early migration. |

## Consequences
**Positive**
- One codebase and one deployment for the UI and the server logic.
- Server rendering makes the public catalogue fast (P003 needs results in under 1 second).
- Built-in routing, layouts and middleware-style request handling for auth guards (P002-FR19).

**Negative / trade-offs**
- Ties the project to the React and Next.js release cycle. Major upgrades need planning.
- The Server and Client Component boundary needs discipline. Secrets and Prisma must never be imported into client code.

## Open points
All resolved (2026-12-23):

| ID | Point | Resolution |
|----|-------|-----------|
| T100-Q1 | Styling and UI library | Tailwind CSS + shadcn/ui → **T110** |
| T100-Q2 | i18n library | next-intl → **T110** |
| T100-Q3 | Hosting | Docker on our own server → **T700** |
| T100-Q4 | Package manager | **pnpm** → T100-R8 |

## Change history
| Date | Change |
|------|--------|
| 2026-12-23 | Created and accepted. |
| 2026-12-23 | Open points resolved: pnpm (R8), standalone output (R9); UI/i18n in T110; hosting in T700. |
