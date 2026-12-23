# T110 — UI & Internationalisation: Tailwind CSS, shadcn/ui, next-intl

| Field | Value |
|-------|-------|
| Status | Accepted |
| Date | 2026-12-23 |
| Deciders | Project owner |
| Supersedes | — |
| Related | T100, T300, P001 |

## Context
The UI must be responsive (P001-D5, P001-FR03) and fully bilingual: English left-to-right and Arabic right-to-left (P001-D6, P001-FR01, P001-FR02). Emails must also be sent in the member's language (P002, P006-FR12). This refines T100 (it answers T100-Q1 and T100-Q2).

## Decision
- **Styling:** Tailwind CSS, the version installed by `create-next-app` for Next.js 16.
- **Components:** **shadcn/ui**. Its components are copied into the repo under `src/components/ui/` and owned by us.
- **i18n:** **next-intl**, with locales `en` and `ar` in the URL path (T100-R7).

## Rules
| ID | Rule |
|----|------|
| T110-R1 | Use **logical** Tailwind utilities only (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`). Never use the physical `ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left` or `text-right`. This makes RTL work automatically. A lint rule or review checklist enforces it. |
| T110-R2 | Icons that point a direction (arrows, chevrons) flip in RTL with `rtl:rotate-180` or a direction-aware icon. |
| T110-R3 | Each UI component is checked in **both** `en` and `ar` before it's done. |
| T110-R4 | All user-facing text lives in `messages/en.json` and `messages/ar.json`. Components never contain hard-coded strings. Missing keys fail the build or test. |
| T110-R5 | Server Action errors return **message keys**, not English sentences (T300-R7). The UI translates them. |
| T110-R6 | Dates, numbers and money are formatted with next-intl formatters (`useFormatter` / `getFormatter`). Never concatenate them into strings by hand. Money shows "25 EGP" in English and "٢٥ ج.م" in Arabic (P006-FR09). |
| T110-R7 | Emails are rendered with the same message catalogues, in the recipient's stored language preference (T600). |
| T110-R8 | The user's language choice is stored on their account and in a cookie, so it is remembered (P001-FR01). |
| T110-R9 | Fonts are loaded with `next/font`: **IBM Plex Sans Arabic** for Arabic and **IBM Plex Sans** for Latin script, self-hosted by `next/font`. |
| T110-R10 | The **default locale is Arabic** (`ar`). A first-time visitor always sees Arabic, whatever their browser language, and next-intl locale detection is turned off. `/` redirects to `/ar`. After a user switches language, their choice wins (T110-R8). |
| T110-R11 | The Arabic UI shows numbers in **Arabic-Indic digits (٠-٩)**: dates, counts, fines, phone numbers and National IDs. Use next-intl/`Intl` with the `ar-EG` locale (numbering system `arab`). |
| T110-R12 | Inputs accept **both** Western (0-9) and Arabic-Indic (٠-٩) digits. Values are converted to Western digits on the server before they are validated or stored, so data is always stored with 0-9. This matters for phone, National ID, ISBN, copy ID and CSV import. |
| T110-R13 | Identifiers meant to be typed or scanned elsewhere (ISBN, copy ID) are shown in Western digits even in the Arabic UI, so barcodes and external systems match. |

## Alternatives considered
| Option | Why not chosen |
|--------|----------------|
| Tailwind only, hand-built components | Slower to build accessible components (dialogs, menus, forms). |
| MUI | Heavier runtime styling and harder to customise. It doesn't fit Tailwind or Server Components as well. |
| next-i18next / react-i18next | Designed around the Pages Router. next-intl supports App Router and Server Components directly. |

## Consequences
**Positive**
- One styling system. RTL works mostly through logical properties instead of a separate stylesheet.
- shadcn/ui code is ours, so it can be adjusted for RTL where needed.
- Translations are available in Server Components, Server Actions and emails.

**Negative / trade-offs**
- Every string needs two translations, and Arabic copy needs a reviewer who reads Arabic.
- Some third-party components may not handle RTL well and need fixes.

## Open points
All resolved (2026-12-23):

| ID | Point | Resolution |
|----|-------|-----------|
| T110-Q1 | Default locale | Always Arabic → T110-R10 |
| T110-Q2 | Arabic UI digits | Arabic-Indic (٠-٩); input accepts both → T110-R11, R12 |
| T110-Q3 | Fonts | IBM Plex Sans Arabic + IBM Plex Sans → T110-R9 |

## Change history
| Date | Change |
|------|--------|
| 2026-12-23 | Created and accepted (resolves T100-Q1 and T100-Q2). |
| 2026-12-23 | Open points resolved: Arabic default locale (R10), Arabic-Indic digits (R11–R13), IBM Plex fonts (R9). |
