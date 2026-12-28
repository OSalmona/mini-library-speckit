# Feature Specification: User Authentication

**Feature Branch**: `002-user-authentication`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User description: "specify phase 2 in phaes folders"

**Sources**: [Phase 02](../../phases/02-authentication.md), [P002](../../prds/P002-authentication.md), [P001](../../prds/P001-product-overview.md), and the TDRs cited by ID below. If this spec disagrees with a PRD or an accepted TDR, the PRD or TDR wins.

## Clarifications

### Session 2026-12-28

- Q: Does a successful password reset also clear a login lock? → A: Yes. It clears the lock and the failed-login count (P002-D17).
- Q: Which account security events should the system write to its logs? → A: Key events only: account locked, limit reached, password reset completed and email failed to send. Accounts are identified by internal ID, never by email.
- Q: When someone resets their password using the emailed link, should their email address also count as verified? → A: Yes. Setting the new password also marks the email as verified (P002-D18).
- Q: When someone logs in and their browser remembers a different language from the one saved on their account, which language should the app use? → A: The browser's language, and the account is unchanged. The account's language applies only if the browser remembers none.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create an account (Priority: P1)

A visitor registers with their full name, email, phone number, National ID and a password. They are logged in straight away and receive an email asking them to verify their address. If something is wrong, they see what to fix next to each field and don't have to retype everything.

**Why this priority**: Nobody can borrow without an account, and self-registration is a product goal (P002-US1, P001 G-1).

**Independent Test**: Register with valid details and check that the account exists as an unverified member, the visitor is logged in and an email arrives. Then submit each kind of invalid or duplicate detail.

**Acceptance Scenarios**:

1. **Given** an email, phone number and National ID that are not in use, **when** the visitor submits valid details, **then** an unverified member account is created, they are logged in, and a verification email is sent (P002-AC1).
2. **Given** an email already registered in any letter case, **when** a visitor registers with it, **then** they see "An account with this email already exists." (P002-AC2, BR-07).
3. **Given** a National ID already registered, **when** a visitor registers with it, **then** they see "An account with this National ID already exists." (P002-AC3, BR-10).
4. **Given** the phone number 01012345678 is already registered, **when** a visitor registers with it, **then** they see "An account with this phone number already exists." (P002-AC9, BR-11).
5. **Given** a National ID with 13 digits or containing letters, **when** the visitor submits the form, **then** it is rejected with an error on that field (P002-AC4).
6. **Given** a form with any error, **when** it is shown again, **then** each error is next to its field and every value is kept except the passwords (P002-FR07).
7. **Given** a phone number and National ID typed in Arabic-Indic digits, **when** the visitor registers, **then** they are accepted and treated as the same numbers typed in 0-9 (P001-FR06).

---

### User Story 2 - Log in and out (Priority: P1)

A person with an account logs in with their email and password and returns to the page they came from. They can log out from any page. If they leave a shared computer, the session ends by itself after 30 minutes without activity.

**Why this priority**: Members and librarians both need it, and every later phase depends on knowing who is using the app (P002-US2, P002-US3).

**Independent Test**: With an existing account, log in, log out, open a login-only page while logged out, and leave a session idle.

**Acceptance Scenarios**:

1. **Given** correct details, **when** the user logs in, **then** they return to the page they came from, or to the default page if there is none (P002-FR14).
2. **Given** a wrong password or an email with no account, **when** someone tries to log in, **then** both cases show "Invalid email or password" (P002-AC6, P002-FR12).
3. **Given** a logged-out visitor, **when** they open a login-only page, **then** they are taken to login, and to that page after logging in (P002-FR19).
4. **Given** a logged-in user on any page, **when** they log out, **then** the session ends on the server and cannot be used again (P002-FR17).
5. **Given** 30 minutes without activity, **when** the user next opens a login-only page, **then** they must log in again (P002-FR18).
6. **Given** a user who stays active, **when** more than 30 minutes have passed since login, **then** they are still logged in (P002-FR18).

---

### User Story 3 - Verify an email address (Priority: P2)

A new member opens the link in their email and confirms their address. Until then, the app reminds them to verify and lets them request another email.

**Why this priority**: Borrowing in phase 05 needs a verified email (BR-05), but registering and logging in are useful without it.

**Independent Test**: Register, open the link from the local inbox, confirm, and check the account is verified. Repeat with used, expired and altered links, and with Resend.

**Acceptance Scenarios**:

1. **Given** a valid link less than 24 hours old, **when** the member opens it and confirms, **then** the account becomes verified and the reminder disappears (P002-FR08, FR10).
2. **Given** a valid link, **when** it is only opened and not confirmed, **then** nothing changes (T300-R12).
3. **Given** a link that is expired, already used or altered, **when** someone tries to use it, **then** they are told it is no longer valid and how to get a new one, and nothing changes.
4. **Given** a logged-in, unverified member, **when** they view any page, **then** they see "Verify your email to borrow books" with a **Resend email** action (P002-FR09).
5. **Given** that notice, **when** the member chooses Resend email, **then** a new verification email arrives and the page confirms it was sent.

---

### User Story 4 - Recover a forgotten password (Priority: P2)

A person who forgot their password asks for a reset link by email and sets a new password. Everyone logged in to that account is logged out.

**Why this priority**: Without it, a forgotten password needs staff help (P002-US4), but it only matters once accounts exist.

**Independent Test**: Request a reset for an existing and an unknown email, set a new password from the link, and check the old password, old sessions and used link all stop working.

**Acceptance Scenarios**:

1. **Given** any email address, registered or not, **when** a reset is requested, **then** the page shows "If this email exists, we've sent a reset link" (P002-FR15).
2. **Given** a reset link less than 1 hour old, **when** the user sets a valid new password, **then** the new password works and the old one does not (P002-AC7).
3. **Given** a reset link that is used, expired or altered, **when** someone tries to use it, **then** it fails and offers a way to request a new link (P002-AC7, FR16).
4. **Given** an account logged in on two devices, **when** its password is reset, **then** both sessions end (P002-FR16).
5. **Given** a new password that breaks the policy or doesn't match its confirmation, **when** it is submitted, **then** the error appears next to the field and the link can still be used.
6. **Given** a locked account, **when** its password is reset, **then** the user can log in with the new password straight away and has 5 new attempts (P002-D17).
7. **Given** an unverified account, **when** its password is reset through the emailed link, **then** the account is also verified and the verification notice no longer appears (P002-D18).

---

### User Story 5 - Protection against guessing and abuse (Priority: P2)

An account locks for a short time after repeated failed logins, and one source cannot flood the login, registration or email forms. Neither protection reveals whether an account exists.

**Why this priority**: Accounts hold National IDs and phone numbers, so this must ship with login, but it can be built and tested separately.

**Independent Test**: Fail login 5 times and test the correct password during and after the lock. Then exceed each limit from one address.

**Acceptance Scenarios**:

1. **Given** 5 consecutive failed logins, **when** the correct password is entered within 15 minutes, **then** the user sees "Invalid email or password"; after 15 minutes the correct password works (P002-AC11).
2. **Given** a lock that has expired, **when** one wrong password is entered, **then** the account is not locked again (P002-AC12).
3. **Given** 4 failed logins and then a successful one, **when** another login fails, **then** it counts as the first failure.
4. **Given** several failed logins sent at the same moment, **when** they are processed, **then** every one is counted (T510-R10).
5. **Given** an address that has reached a limit, **when** it tries again, **then** it sees the same "too many attempts" message whether or not the account exists (T510-R8). When a new time window starts, attempts work again.

---

### User Story 6 - Language follows the account (Priority: P3)

A member's chosen language is saved with their account, so emails arrive in that language and a new device picks it up at login.

**Why this priority**: The language choice already works per browser from phase 01. This extends it to emails and other devices.

**Independent Test**: Register in English, check the email language, switch to Arabic, request another email, then log in from a clean browser.

**Acceptance Scenarios**:

1. **Given** a visitor registering in English, **when** the verification email arrives, **then** it is in English and its link opens an English page.
2. **Given** a logged-in user, **when** they switch language, **then** the new choice is saved on the account and used for later emails (T110-R8).
3. **Given** a browser with no remembered language, **when** a user logs in, **then** the app uses the language saved on their account.
4. **Given** a browser that remembers Arabic and an account saved with English, **when** the user logs in, **then** the app stays in Arabic, the account still has English, and emails still arrive in English.

---

### User Story 7 - The first librarian account (Priority: P3)

The person setting up the system creates a librarian account with a setup command, because librarians can never self-register.

**Why this priority**: No librarian screen exists until phase 03, but that phase cannot start without this account.

**Independent Test**: Run the setup command twice on an empty database, log in as the librarian, and try to register with a librarian role.

**Acceptance Scenarios**:

1. **Given** a database with no librarian, **when** the setup command runs, **then** one librarian account exists and can log in (P002-D11).
2. **Given** the librarian already exists, **when** the command runs again, **then** no duplicate is created and the existing account is unchanged.
3. **Given** a registration request altered to ask for the librarian role, **when** it is submitted, **then** no librarian account is created.
4. **Given** a page or action restricted to librarians, **when** a member or visitor uses it, **then** access is refused on the server.

### Edge Cases

- **Several duplicates at once**: if the email, phone and National ID are all in use, each field shows its own error.
- **Two registrations at the same moment with the same detail**: only one account is created, and the other person sees the duplicate message.
- **Email can't be sent**: registration still succeeds, and the member can use Resend (T600-R5). A failed reset email shows the same message as FR-019.
- **Attempts during a lock**: they do not extend the lock or count toward the next one.
- **Return address pointing to another website**: it is ignored, and the user goes to the default page.
- **Logged-in user opens login or registration**: they are sent to the default page.
- **Verification link opened while logged out or on another device**: it works, and it does not log anyone in.
- **Resend after the account was verified elsewhere**: no email is sent, and the user is told the email is already verified.
- **Session expires while a form is open**: submitting it leads to login, and nothing is changed.
- **Client address can't be determined**: the attempt counts against one shared limit and is never let through uncounted (T510-R7).
- **Arabic-Indic digits in a password**: they are kept exactly as typed, because conversion applies only to number fields.

## Requirements *(mandatory)*

### Functional Requirements

**Registration**

- **FR-001**: Visitors MUST be able to register with full name, email, phone number, National ID, password and password confirmation, all required (P002-FR01).
- **FR-002**: The email MUST have a valid format and be unique, ignoring letter case (P002-FR02, BR-07).
- **FR-003**: The National ID MUST be exactly 14 digits and unique (P002-FR03, BR-10).
- **FR-004**: The phone number MUST be a valid Egyptian mobile number as defined in P002-D12, and unique (P002-FR04, BR-11).
- **FR-005**: The phone number and National ID fields MUST accept 0-9 and Arabic-Indic digits and MUST be stored as 0-9 (P001-FR06, T110-R12).
- **FR-006**: The password MUST meet the policy in P002-D8, and the confirmation MUST match (P002-FR05).
- **FR-007**: A successful registration MUST create an unverified account with the Member role, log the user in and send a verification email (P002-FR06). Registration MUST NOT be able to set any other role.
- **FR-008**: Validation errors MUST appear next to their field, and entered values MUST be kept, except passwords (P002-FR07).

**Email verification**

- **FR-009**: The verification email MUST contain a single-use link that expires after 24 hours (P002-FR08).
- **FR-010**: The link MUST open a page where the user confirms. Opening the link alone MUST NOT change anything (P002-FR10, T300-R12).
- **FR-011**: Unverified members MUST be able to log in and browse, and MUST see the verification notice with a Resend email action on every page (P002-FR09).

**Login**

- **FR-012**: Users MUST be able to log in with email and password (P002-FR11).
- **FR-013**: Every failed login MUST show the same generic message, including for an unknown email or a locked account (P002-FR12, P002-D15).
- **FR-014**: An account MUST lock for 15 minutes after 5 consecutive failed logins. A successful login MUST reset the count, and an expired lock MUST give 5 new attempts (P002-FR13, P002-D16).
- **FR-015**: After login, the user MUST return to the page they came from, or to the default page. Return addresses outside the site MUST be ignored (P002-FR14).

**Password reset**

- **FR-016**: Users MUST be able to request a reset link by email address (P002-FR15).
- **FR-017**: The reset link MUST be single-use and expire after 1 hour (P002-FR16).
- **FR-018**: Setting a new password MUST apply FR-006 and end all of that account's sessions (P002-FR16).
- **FR-019**: A reset request MUST always show the same message, whether or not the account exists (P002-FR15).
- **FR-020**: A successful password reset MUST clear any login lock and set the failed-login count to zero. Requesting a reset or opening the link MUST NOT (P002-FR16, P002-D17).
- **FR-036**: A successful password reset MUST also mark the account's email as verified (P002-FR16, P002-D18).

**Logout, sessions and access**

- **FR-021**: Logged-in users MUST be able to log out from any page, which ends the session on the server (P002-FR17).
- **FR-022**: A session MUST expire after 30 minutes without activity, and activity MUST extend it (P002-FR18).
- **FR-023**: Opening a login-only page while logged out MUST lead to login and then back to that page (P002-FR19).
- **FR-024**: The system MUST provide one shared check for "logged-in member" and one for "librarian" that later phases apply to pages and actions. Both MUST be enforced on the server (T500-R8, T300-R4).
- **FR-025**: The header MUST offer login and registration to visitors, and logout to logged-in users.

**Abuse protection and privacy**

- **FR-026**: Login, registration, resend verification, reset requests and setting a new password MUST be limited per network address, with the limits in T510-R5. Every submission that passes validation MUST count, whether or not it succeeds. One that fails validation reaches no account data and sends no email, so it does not count.
- **FR-027**: Limit messages MUST NOT reveal whether an account exists (T510-R8).
- **FR-028**: Passwords MUST be stored only as a strong salted hash (P002 non-functional requirements).
- **FR-029**: Passwords, National IDs, phone numbers and link tokens MUST NOT appear in logs. National IDs and phone numbers MUST be visible only to the member concerned and to librarians (Constitution IV).
- **FR-030**: Network addresses used for limits MUST be deleted as defined in T510-R9.
- **FR-035**: The system MUST log these events: account locked, limit reached, password reset completed and email failed to send. Each entry MUST give the event and time, plus the account's internal ID when the account is known. A limit entry MUST name the flow. Entries MUST NOT contain email or network addresses, or anything FR-029 prohibits.

**Language**

- **FR-031**: Every screen and email in this feature MUST be available in Arabic and English and meet the phase 01 standards for layout, accessibility and browsers (P001-FR01, FR02, FR03, FR07, FR09).
- **FR-032**: The account MUST store the user's language, set from the language used at registration and updated when a logged-in user switches (T110-R8).
- **FR-033**: Emails MUST use the language saved on the account, and their links MUST open in that language (T110-R7).
- **FR-037**: At login, a language remembered by the browser MUST stay in use and MUST NOT change the account. If the browser remembers none, the app MUST use the account's language and remember it on that browser. This adds one case to phase 01's FR-004, where only the language switcher sets the remembered choice.

**Librarian account**

- **FR-034**: A setup command MUST create the first librarian account. It MUST be safe to run more than once, and its credentials MUST NOT be committed (P002-D11, T500-R10).

### Key Entities

- **User**: a person with an account. Has a name, unique email, unique phone number, unique National ID, role (Member or Librarian), verified status, language, failed-login count and lock end time.
- **Credential**: the hashed password belonging to one user.
- **Session**: one logged-in browser for one user. It ends at logout, on a password reset or after 30 minutes without activity.
- **Email link**: a single-use, expiring permission to verify an email or reset a password.
- **Attempt counter**: the number of recent attempts for one flow from one network address.

### Out of Scope

- Blocking an unverified member from borrowing (P002-AC5): phase 05.
- Changing email, phone number or National ID (P002-FR20 to FR22, P002-AC10): phase 09.
- Browsing and searching the catalogue without login (P002-AC8): phase 04.
- Social login, two-factor authentication and SMS verification (P002 out of scope).
- Deleting accounts, and screens for managing users or librarians.
- Production HTTPS and the production email provider: phase 10.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new visitor can register in under 3 minutes and verify their email in under 1 further minute after it arrives, without staff help.
- **SC-002**: P002-AC1, AC2, AC3, AC4, AC6, AC7, AC9, AC11 and AC12 all pass in both languages.
- **SC-003**: When 20 registrations using the same email, phone number or National ID are submitted at once, exactly 1 account is created.
- **SC-004**: Responses for existing and non-existing accounts show identical content in 100% of login, reset-request and limit tests.
- **SC-005**: Every limit in T510-R5 blocks the first attempt above it, and every case listed in T510-R10 passes.
- **SC-006**: Every used, expired or altered email link is rejected and changes nothing.
- **SC-007**: After a logout or password reset, 100% of the affected sessions are refused on their next request.
- **SC-008**: A search of all logs produced by the test run finds no passwords, National IDs, phone numbers, email addresses or link tokens, and finds one entry for each event in FR-035 that the tests trigger.
- **SC-009**: Every screen has zero WCAG 2.2 AA violations in automated checks, works by keyboard alone, and has no horizontal scrolling at 360 px, in both languages.

## Assumptions

- **Default page**: P002-FR14 names the catalogue, which doesn't exist until phase 04. Until then, the default page is the home page.
- **Login-only pages**: this phase has no real login-only page or librarian page, so FR-023 and FR-024 are proven with test-only pages.
- **Activity** means a request the user causes, such as opening a page or submitting a form. Reading or typing without a request does not count, and neither do pages the browser loads ahead of time.
- **Older links**: verifying an account or resetting a password cancels every other outstanding link of the same kind for that account.
- **After a reset**, the user logs in with the new password; they are not logged in automatically.
- **Full name** is one field of 1 to 100 characters in any script. **Passwords** may be up to 128 characters, and letters and digits of any script count toward the policy.
- **Number fields**: spaces and dashes are removed before checking, as in `Engineering/database.md`. The National ID is checked only for 14 digits, not for a valid birth date or region.
- **Registration messages** reveal that an email, phone number or National ID is registered. P002-AC2, AC3 and AC9 require this, and the registration limit reduces abuse.
- **The librarian account** needs the same identity details as a member, and is created as verified.
- P002 still has status `Draft`. This spec treats its decisions as settled because it lists no open questions.
- **Dependency**: phase 01 is merged and provides the shell, email sending, digit conversion, shared result format and test setup.
- **Dependency**: T500-Q1 must be checked first in planning. If a flow can't work as T500 decided, work on it stops until the project owner decides.
