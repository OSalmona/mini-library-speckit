# Research: Bilingual Foundation

Checked on 2026-12-27 against the installed Next.js 16.5.3 docs, the npm registry and the official docs linked below.

## R1. Prisma and PostgreSQL versions

- **Decision**: Prisma 7 (7.10.1 today) and PostgreSQL 18, chosen by the project owner and recorded in [T410](../../tdrs/T410-prisma-7-and-postgresql-18.md).
- **Rationale**: Prisma 8 doesn't read `schema.prisma` and has no `generate` or `migrate dev` ([release status](https://www.prisma.io/docs/orm/release-status)), which T400-R1 and R2 require. Better Auth 1.7.32 declares Prisma `^5 || ^6 || ^7`. Prisma 7 [lists PostgreSQL up to 18](https://www.prisma.io/docs/orm/v7/reference/supported-databases).
- **Alternatives considered**: Prisma 8 (needs T400 and T310 rewritten); PostgreSQL 19 (not listed for Prisma 7).

## R2. Prisma 7 setup

- **Decision**: Use the `prisma-client` generator with output in `src/generated/prisma` (git-ignored), the `@prisma/adapter-pg` driver adapter, and `prisma.config.ts` for the connection. Load `.env` there with Node's `process.loadEnvFile`. Run `prisma generate` after install.
- **Rationale**: Prisma 7 requires an output path and a driver adapter, and [doesn't load `.env` itself](https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference). Node 26 loads the file without another package.
- **Alternatives considered**: `dotenv`, an unnecessary dependency.

## R3. Reading the locale

- **Decision**: Make `src/app/[locale]/layout.tsx` the root layout. `src/i18n/request.ts` reads `locale` from `next/root-params`, uses an explicit locale when a caller passes one, and calls `notFound()` for unknown values. `generateStaticParams` returns `ar` and `en`.
- **Rationale**: `cacheComponents` is on. Root params keep pages prerendered without `setRequestLocale`, as [next-intl recommends](https://next-intl.dev/blog/nextjs-root-params). They don't work in Server Actions, so actions must pass the locale explicitly.
- **Alternatives considered**: `setRequestLocale` in every page (the older workaround).

## R4. Choosing and remembering the language

- **Decision**: Set `localeDetection: false` and `localeCookie: false` in next-intl, and don't use its middleware. Our `src/proxy.ts` handles only addresses without a supported locale: it redirects to the remembered language, or to `ar`. `setLocaleAction` is the only code that writes the `NEXT_LOCALE` cookie.
- **Rationale**: With detection off, as T110-R10 requires, next-intl [also ignores the cookie](https://next-intl.dev/docs/routing/configuration), so English would never be remembered at `/`. With detection on, a visitor's browser language would count. next-intl's own cookie also follows the most recently detected locale, so a shared link could change the remembered choice, which FR-004 forbids. T110-R10 itself says the user's choice wins after a switch.
- **Alternatives considered**: next-intl middleware with detection on and the `Accept-Language` header removed. It still changes the cookie on shared links.
- **Cookie**: one year, `Path=/`, `SameSite=Lax`, `HttpOnly`. It isn't `Secure`, because it holds no sensitive data and some browsers refuse such cookies on local HTTP, which would break the tests.

## R5. Language switcher

- **Decision**: A form that submits `setLocaleAction` with the target locale and the current path and query. The action validates both, sets the cookie and redirects. The button shows the target language's own name, marked with its `lang`.
- **Rationale**: Constitution II requires state changes to be Server Actions, and the form works before JavaScript loads (T300-R9). In that case the path is kept but the query may be lost, because prerendered HTML doesn't know it. The return path must be a path on this site, so the action can't be used as an open redirect.
- **Alternatives considered**: a plain link to the other locale (nothing would remember the choice); writing the cookie in the browser (bypasses the action layer).

## R6. Not-found and error pages

- **Decision**: The proxy sends every address without a locale to a localised one, including unknown files. A `[...rest]` page calls `notFound()`, so `[locale]/not-found.tsx` serves them all. `[locale]/error.tsx` handles page failures. `global-error.tsx` handles failures in the root layout, finds the language from the address and falls back to Arabic.
- **Rationale**: This avoids the experimental `global-not-found` file. Error pages use `retry()`, the current Next.js name, and never show `error.message`.
- **Testing**: `page.e2e.tsx` throws on purpose. `pageExtensions` includes `e2e.tsx` only when `E2E=1`, so production builds never contain it.
- **Alternatives considered**: `global-not-found.tsx` (experimental and has no locale).

## R7. Arabic-Indic digits

- **Decision**: Define named number and date formats that set `numberingSystem: "arab"` for Arabic, and always use them. A message check rejects bare `{x, number}` and `#` in `ar.json`, because both use the plain locale. The time zone is `Africa/Cairo`.
- **Rationale**: Tested on Node 26: plain `ar` prints `1,234.5`, while `ar-EG` prints `١٬٢٣٤٫٥`. Without this, every number would break T110-R11 unnoticed.
- **Alternatives considered**: using `ar-EG` as the app locale. T110 fixes `ar` for the URL, and mapping between the two would complicate every link.

## R8. Styles, fonts and components

- **Decision**: Load IBM Plex Sans Arabic and IBM Plex Sans with `next/font/google` (T110-R9). Set up shadcn/ui with its RTL option and add only `button`. Remove the starter's dark colours and set `color-scheme: light`.
- **Rationale**: shadcn/ui has [first-class RTL support](https://ui.shadcn.com/docs/rtl). `next/font` downloads the fonts at build time and serves them from our own site.
- **Alternatives considered**: adding more components now (Constitution VII).

## R9. Test tools

- **Decision**: Vitest for unit and database tests, Playwright for end-to-end tests, and `@axe-core/playwright` for accessibility.
- **Rationale**: Vitest runs TypeScript and ES modules with little setup and supports Node 26. Playwright runs all three browser engines that FR-019 requires, and Next.js documents both. axe has WCAG 2.2 AA rules and runs inside Playwright.
- **Limits**: axe finds only some accessibility problems, so the manual keyboard check stays. Playwright runs recent engine builds, so the minimum versions in FR-023 need a separate check on real or hosted browsers.
- **Alternatives considered**: Jest (more setup for ES modules); Cypress (WebKit support is experimental); Node's test runner (no path aliases or module stubs without extra work).

## R10. Database tests

- **Decision**: Use a separate `mini_library_test` database on the local server, reset once per run (T400-R11). Setup refuses to run unless the database name ends in `_test`. Transaction tests create their own scratch tables, never through a migration.
- **Rationale**: The name check prevents a wrong setting from wiping development data. The phase has no tables of its own, but rollback and deadlock need real rows.

## R11. Transactions and retries

- **Decision**: One first attempt plus up to 3 retries, with a short random wait between them. Retry on `40P01`, `40001` and a violation of `loan_one_active_per_copy`. Then throw `TransactionConflictError`, which services turn into a business error.
- **Rationale**: This is T210-R7. Prisma reports deadlocks as `P2034` for its own queries, while raw SQL errors carry the database code in a different place, so one helper must recognise both.

## R12. Lint rules and message checks

- **Decision**: One `no-restricted-imports` block per folder, covering `@/` aliases and relative paths. `no-restricted-syntax` rejects physical utilities, including variants such as `sm:-ml-2`. A Vitest test compares message keys, and typed next-intl messages catch unknown keys at typecheck.
- **`server-only`**: a `no-restricted-syntax` rule for `src/server/**` rejects a file that doesn't import it.
- **Rationale**: No extra plugins. Later ESLint blocks replace the options of earlier ones for the same rule, so each folder needs its complete list. Code samples in `tests/lint/` prove that each rule fails when it should (SC-004).

## R13. Continuous integration

- **Decision**: GitHub Actions on pull requests with parallel jobs: static checks, unit and database tests, and end-to-end tests split by browser engine. PostgreSQL 18 and Mailpit run as service containers. Actions are pinned to a major version: `checkout` v7, `setup-node` v7, `pnpm/action-setup` v6.
- **Rationale**: T700-R8. Independent jobs finish sooner and show which area failed.
- **Out of scope**: building and deploying images (phase 10).
