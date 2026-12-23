# Mini Library

A small library system: members register, search the catalogue, and borrow books (max 3 at a time, 14-day loans, 5 EGP/day late fine).

- **What we build:** [`prds/`](prds/README.md) — product requirements (P001…)
- **How we build it:** [`tdrs/`](tdrs/README.md) — technical decisions (T100…)

## Stack
Next.js 16 (App Router, Server Actions) · PostgreSQL · Prisma · Better Auth · Tailwind CSS + shadcn/ui · next-intl (Arabic / English) — see the TDRs for the reasons and rules.

## Getting started

Requirements: Node.js 26 (see `.nvmrc`) and pnpm.

```bash
nvm use          # Node version from .nvmrc
pnpm install
pnpm dev         # http://localhost:3000
```

| Script | Does |
|--------|------|
| `pnpm dev` | Start the dev server (Turbopack) |
| `pnpm build` | Production build (standalone output, T100-R9) |
| `pnpm start` | Run the production build |
| `pnpm lint` | ESLint |
