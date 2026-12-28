# Feature Specification: Bilingual Foundation

**Feature Branch**: `001-bilingual-foundation`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "for 01-foundation.md in phases folder"

**Sources**: [Phase 01](../../phases/01-foundation.md), [P001](../../prds/P001-product-overview.md), and the TDRs cited by ID below. If this spec disagrees with a PRD or an accepted TDR, the PRD or TDR wins.

## Clarifications

### Session 2026-12-27

- Q: What accessibility standard must every screen meet? → A: WCAG 2.2 level AA, with automated checks in both languages plus a manual keyboard check.
- Q: Should the app have a dark theme in v1, or only a light one? → A: Light theme only; the starter's automatic dark colours are removed.
- Q: When someone opens a shared link in the other language, should that change their remembered language? → A: No. The link opens in its own language, and only the language switcher changes the remembered choice.
- Q: Which browsers must the app work in? → A: Chrome, Edge and Firefox 111+ and Safari 16.4+, on desktop and mobile, with end-to-end tests in all three browser engines.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Arabic from the first visit (Priority: P1)

A first-time visitor opens Mini Library and sees it in Arabic, laid out right to left, whatever language their browser prefers. The header, navigation and page content are readable on a phone or a desktop.

**Why this priority**: Arabic is the default experience for every visitor (P001-D8). Every later screen sits inside this shell.

**Independent Test**: Open the site root in a clean browser set to English, at 360 px and at desktop width, and check the language, direction and layout.

**Acceptance Scenarios**:

1. **Given** a first-time visitor whose browser prefers English, **when** they open the site root, **then** the Arabic home page appears, laid out right to left (P001-FR02, FR05).
2. **Given** a screen 360 px wide, **when** the visitor opens any page in this feature, **then** all content and controls can be reached without horizontal scrolling (P001-FR03).
3. **Given** the Arabic interface, **when** a page shows a number or date, **then** it uses Arabic-Indic digits (P001-D9), except for identifiers exempted by T110-R13.

---

### User Story 2 - Switch language and have it remembered (Priority: P1)

A visitor who prefers English switches from any page. They stay on the same page, now in English and left to right. When they come back later, the site opens in English.

**Why this priority**: Both languages are equal (Constitution V), and P001-FR01 requires switching at any time with a remembered choice.

**Independent Test**: Switch to English, close the browser, reopen the site root and check that it opens in English. Repeat for switching back to Arabic.

**Acceptance Scenarios**:

1. **Given** a visitor on any page in Arabic, **when** they choose English, **then** the same page appears in English, laid out left to right.
2. **Given** a visitor who chose English, **when** they close the browser and later open the site root, **then** it opens in English.
3. **Given** a visitor who chose English, **when** they switch back to Arabic, **then** Arabic becomes the remembered choice.
4. **Given** a visitor whose remembered choice is Arabic, **when** they open an English link and later open the site root, **then** the link opens in English and the site root opens in Arabic.
5. **Given** a visitor using only a keyboard or a screen reader, **when** they reach the language switcher, **then** they can identify and operate it.

---

### User Story 3 - Clear pages when something goes wrong (Priority: P2)

A visitor who follows a broken link, or hits an unexpected failure, sees a clear page in their language with a way forward.

**Why this priority**: Every later phase relies on these pages, but the shell is useful before them.

**Independent Test**: Open a non-existent address and trigger a deliberate failure in each language.

**Acceptance Scenarios**:

1. **Given** a visitor using either language, **when** they open an address that does not exist, **then** a not-found page appears in that language with a link to the home page.
2. **Given** an unexpected failure while showing a page, **when** the error page appears, **then** it is in the current language, offers a retry and a link home, and reveals no technical details.

---

### User Story 4 - A dependable base for later phases (Priority: P2)

A contributor sets up the project from its instructions, runs it with a local database and a local email inbox, and proposes a change. Automated checks reject changes that break the agreed rules.

**Why this priority**: Visitors do not see it, but phases 02–10 all build on it, and mistakes caught here are not repeated in each phase.

**Independent Test**: Set up from a clean checkout, run every check, then submit changes that each break one rule and confirm that each is rejected.

**Acceptance Scenarios**:

1. **Given** a clean checkout and the documented prerequisites, **when** a contributor follows the setup instructions, **then** the app, database and local email inbox all run.
2. **Given** a required setting is missing or malformed, **when** the app starts, **then** it stops and names the setting without printing secret values.
3. **Given** a proposed change with a message missing in one language, an import that breaks a layer boundary, or a physical left/right style, **when** the checks run, **then** they fail and identify the cause.
4. **Given** a multi-step database operation that fails partway, **when** it ends, **then** none of its changes remain.
5. **Given** two operations that deadlock, **when** one is aborted by the database, **then** it is retried automatically and both complete.
6. **Given** the local email inbox is running, **when** a test email is sent, **then** it arrives there and no real email provider is contacted.

### Edge Cases

- **Shared link in the other language**: the page opens in the language of the link. The remembered choice changes only when the visitor uses the switcher.
- **Remembered choice missing, cleared or invalid**: the visitor is treated as a first-time visitor and sees Arabic.
- **Address with an unsupported language**: the not-found page appears in the remembered language, or in Arabic if there is none.
- **Switching on a page with query parameters**: the path and parameters are kept. If JavaScript is off or hasn't loaded, the path is kept but the parameters may be lost.
- **Switching on the not-found or error page**: the page changes language and does not fail.
- **Digit conversion**: mixed input such as `٠1٢3` becomes `0123`. Leading zeros and all non-digit characters are unchanged, and empty input stays empty.
- **Retries exhausted**: if an operation still collides after its last retry, it fails visibly and leaves no partial changes.
- **Email server unavailable**: the failure is logged without personal data or secrets, and the action the user is waiting for does not fail (T600-R5).

## Requirements *(mandatory)*

### Functional Requirements

**Language and layout**

- **FR-001**: Every screen in this feature MUST be available in Arabic and English (P001-FR01).
- **FR-002**: A visitor with no remembered choice who opens the site root MUST see Arabic, whatever their browser language (P001-FR05, T110-R10).
- **FR-003**: Visitors MUST be able to switch language from every page and stay on the equivalent page (P001-FR01).
- **FR-004**: The system MUST remember the chosen language on that browser and use it on later visits to the site root (P001-FR01, T110-R8). Only the language switcher may change the remembered choice. A link that names a language MUST open in that language and leave the choice unchanged.
- **FR-005**: The Arabic interface MUST be laid out right to left, including directional icons, and the English interface left to right (P001-FR02, T110-R2). This feature has no directional icons, so the icon rule applies from the first one added.
- **FR-006**: Every screen MUST be usable at 360 px width and larger (P001-FR03).
- **FR-007**: Numbers and dates MUST be shown in the format of the current language, following T110-R6, R11 and R13 (P001-D9).

**App shell**

- **FR-008**: Every page MUST share a header with the product name, navigation and the language switcher. The one exception is the page shown when the shared page frame itself fails, because the header is part of that frame.
- **FR-009**: Navigation MUST link only to pages that exist.
- **FR-010**: The system MUST provide a home page, a not-found page and an error page in both languages. The error page MUST NOT reveal technical details.
- **FR-021**: Every screen MUST meet WCAG 2.2 level AA in both languages. Automated accessibility checks MUST run with the end-to-end tests, and each screen MUST also pass a manual keyboard check (P001-FR07).
- **FR-022**: The app MUST use a single light theme, whatever the visitor's device setting. The starter project's automatic dark colours MUST be removed (P001-FR08).
- **FR-023**: Every screen MUST work in Chrome, Edge and Firefox 111 or later and Safari 16.4 or later, on desktop and mobile (P001-FR09).

**Shared building blocks**

- **FR-011**: The system MUST provide one shared conversion from Arabic-Indic digits to 0-9 that later phases apply to their fields (P001-FR06, T110-R12).
- **FR-012**: The system MUST provide one shared result format for user actions, and one shared conversion of validation failures into field errors. Both MUST carry message keys, not sentences (T300-R7, T800-R5).
- **FR-013**: The system MUST provide one shared way to run a multi-step database operation that undoes everything on failure and retries collisions as defined in T210-R7.
- **FR-014**: The system MUST provide one shared way to send email, configured by settings alone. Development and test MUST deliver only to the local inbox (T600-R1, R2, R6).
- **FR-015**: The database MUST be created by a committed, repeatable migration that enables the text features later phases need: `citext` and `pg_trgm` (T200, T400).

**Project setup and quality checks**

- **FR-016**: The project MUST provide a local database and email inbox, plus setup instructions covering every step from a clean checkout (T700-R1).
- **FR-017**: Settings MUST be validated once at startup, and the app MUST refuse to start if any required setting is missing or any setting is malformed. A committed example file MUST list every setting and contain no secrets (T800-R10, T700-R4).
- **FR-018**: Automated checks MUST fail when a message key is missing from either language (T110-R4), an import breaks a layer boundary (T310-R12), or a physical left/right style is used (T110-R1).
- **FR-019**: The project MUST support unit tests, tests against a real database, and end-to-end tests in both languages. End-to-end tests MUST run in all three browser engines: Chromium, Firefox and WebKit.
- **FR-020**: Every pull request MUST automatically run lint, type checks and all tests, with a real database available (T700-R8).

### Key Entities

- **Language preference**: a visitor's chosen language, Arabic or English. It is held in the visitor's browser in this feature.

This feature adds no business data. Each later phase adds the tables it needs.

### Out of Scope

- Business tables, accounts and any catalogue or lending features.
- Saving the language on an account (phase 02).
- User-facing email templates. Each phase adds its own; this feature delivers only the sending capability.
- Applying digit conversion to specific fields. The phases that own those fields do this.
- A dark theme or a theme switch.
- Production container files, image publishing, deployment and backups (phase 10).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of first visits to the site root open in Arabic, right to left, in tests with Arabic, English and French browser preferences.
- **SC-002**: A visitor can change language from any page in at most 2 interactions, and the choice is still used after the browser is closed and reopened.
- **SC-003**: Every screen passes a review in both languages at 360 px and at desktop width, with no horizontal scrolling, clipped text or untranslated text.
- **SC-004**: Every rule violation in FR-018, introduced deliberately one at a time, is rejected by the automated checks.
- **SC-005**: In tests, a failed multi-step operation leaves zero partial changes, and a forced deadlock completes with no manual action.
- **SC-006**: A contributor with the prerequisites installed can go from a clean checkout to a running app in under 15 minutes using only the written instructions.
- **SC-007**: No email leaves the local environment during development or automated tests.
- **SC-008**: Every screen has zero WCAG 2.2 AA violations in automated checks in both languages, and every control can be reached and operated with a keyboard alone.

## Assumptions

- The remembered choice lasts at least one year on the same browser. P001 sets no duration.
- The home page is a short welcome page. Phase 04 adds catalogue content.
- Until phase 02, navigation contains only the home page, because no other destination exists.
- P001 has no numbered acceptance criteria, so the scenarios above expand the acceptance list in the phase file.
- P001-FR01 also covers emails. No user-facing email exists yet, so phases 02 and 07 fulfil that part.
- P001-FR04 (book data is not translated) does not apply until book data exists in phase 03.
- P001 still has status `Draft`. This spec treats its decisions as settled because it lists no open questions.
- An Arabic reader will review the Arabic text before the feature is accepted (T110 trade-offs).
- The planning phase will choose the test tools, because no TDR names them.
