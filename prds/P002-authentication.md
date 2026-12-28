# P002 — Authentication: Register & Login

| Field | Value |
|-------|-------|
| Status | Draft |
| Version | 0.8 |
| Last updated | 2026-12-28 |
| Owner | Product owner — Mini Library |
| Depends on | P001 |

## Summary
This PRD owns the decision of **how people get access**. Anyone can browse the catalogue. To borrow, a person must register with their identity details, verify their email, and log in.

## Decisions
| ID | Decision | Source |
|----|----------|--------|
| P002-D1 | Users can self-register and log in. | Product brief (2026-12-23) |
| P002-D2 | Borrowing and a member's own loans and fines require login (BR-05). | Product brief |
| P002-D3 | Visitors can **browse and search** the catalogue and view book pages without logging in. | Product owner (2026-12-23) |
| P002-D4 | The member must **verify their email** before they can borrow. | Product owner (2026-12-23) |
| P002-D5 | **Password reset by email** is in v1. | Product owner (2026-12-23) |
| P002-D6 | Registration collects **phone number** and **National ID** in addition to name, email and password. | Product owner (2026-12-23) |
| P002-D7 | National ID is **required, unique, and 14 digits** (Egyptian format) (BR-10). | Product owner (2026-12-23) |
| P002-D8 | Password policy: at least 8 characters, with at least 1 letter and 1 number. | Product owner (2026-12-23) |
| P002-D9 | An account locks for 15 minutes after 5 consecutive failed logins. | Product owner (2026-12-23) |
| P002-D10 | A session expires after 30 minutes of inactivity. | Product owner (2026-12-23) |
| P002-D11 | Librarian accounts are created by an admin or seed script and never by self-registration. | Product owner (2026-12-23) |
| P002-D12 | Phone must be an **Egyptian mobile number** (11 digits starting 010/011/012/015) and is **unique** per account (BR-11). | Product owner (2026-12-23) |
| P002-D13 | Verification links expire after **24 hours**; password-reset links after **1 hour**. | Product owner (2026-12-23) |
| P002-D14 | Members can change their own **email** (re-verified) and **phone**. Only a **librarian** can correct a National ID. | Product owner (2026-12-23) |
| P002-D15 | While an account is locked, login shows the same generic message as any failed login, so it never reveals that the account exists. | Product owner (2026-12-25) |
| P002-D16 | When a lock expires, the failed-login count starts again from zero, so the user gets 5 new attempts. | Product owner (2026-12-25) |
| P002-D17 | A successful password reset clears any login lock and sets the failed-login count to zero. | Product owner (2026-12-28) |
| P002-D18 | A successful password reset also marks the account's email as verified, because the link proves control of the inbox. | Product owner (2026-12-28) |

## Business rules

### BR-05 — Login required to borrow
**Public:** catalogue search (P003) and book details (P004).
**Login required:** borrowing (P005), My Loans, and My Fines (P006).
**Login and a verified email required:** borrowing.

### BR-07 — Unique email
Each account has a **unique email address**; the check ignores letter case. Registering with an email already in use is rejected.

### BR-10 — Unique National ID
Each account has a **unique 14-digit National ID**. Registering with a National ID already in use is rejected. This means one person has one account.

### BR-11 — Unique phone
Each account has a **unique Egyptian mobile number**. Registering, or changing to, a phone number already in use is rejected.

## User stories
| ID | As a… | I want to… | So that… |
|----|-------|------------|----------|
| P002-US1 | Visitor | create an account | I can borrow books |
| P002-US2 | Visitor with an account | log in | I can borrow and track my loans |
| P002-US3 | Member | log out | nobody else uses my account on a shared device |
| P002-US4 | Member | reset a forgotten password | I can get back into my account |

## Functional requirements

### Registration
| ID | Requirement |
|----|-------------|
| P002-FR01 | A visitor registers with **full name**, **email**, **phone number**, **National ID**, **password** and **password confirmation**. All fields are required. |
| P002-FR02 | The email must have a valid format and be unique (BR-07). |
| P002-FR03 | The National ID must be exactly 14 digits and unique (BR-10). |
| P002-FR04 | The phone number must be a valid Egyptian mobile number (11 digits, starting 010/011/012/015) and unique (BR-11). |
| P002-FR05 | The password must meet the policy in P002-D8, and the confirmation must match. |
| P002-FR06 | On success, the account is created with role **Member** and status **unverified**, the user is logged in, and a verification email is sent. |
| P002-FR07 | Validation errors appear next to the field. Entered values are kept, except passwords. |

### Email verification
| ID | Requirement |
|----|-------------|
| P002-FR08 | The verification email contains a single-use link that expires after 24 hours (P002-D13). |
| P002-FR09 | An unverified member can log in and browse but **cannot borrow**. The UI shows "Verify your email to borrow books" with a **Resend email** action. |
| P002-FR10 | Opening a valid link marks the account **verified**. |

### Login
| ID | Requirement |
|----|-------------|
| P002-FR11 | A user logs in with **email and password**. |
| P002-FR12 | On failure, show the generic message "Invalid email or password". Never reveal which part was wrong. |
| P002-FR13 | After 5 consecutive failed logins, the account locks for 15 minutes (P002-D9). While it is locked, every login attempt, even with the correct password, shows the message from P002-FR12 (P002-D15). After the lock expires, the user has 5 new attempts (P002-D16). |
| P002-FR14 | After login, the user returns to the page they came from, or the catalogue by default. |

### Password reset
| ID | Requirement |
|----|-------------|
| P002-FR15 | "Forgot password" asks for an email address. It always shows "If this email exists, we've sent a reset link", so it never reveals whether an account exists. |
| P002-FR16 | The reset link is single-use and expires after 1 hour (P002-D13). Setting a new password ends all of that account's sessions and clears any login lock (P002-D17) and marks the email as verified (P002-D18). |

### Logout & session
| ID | Requirement |
|----|-------------|
| P002-FR17 | A logged-in user can log out from any page; the server ends the session. |
| P002-FR18 | A session expires after 30 minutes of inactivity (P002-D10). |
| P002-FR19 | Opening a login-only page while logged out goes to login, then back to that page. |

### Profile
| ID | Requirement |
|----|-------------|
| P002-FR20 | A member can change their **phone** (same rules as P002-FR04). |
| P002-FR21 | A member can change their **email**. The new email must be unique (BR-07) and is unverified until confirmed, so borrowing is blocked until then (BR-05). |
| P002-FR22 | Only a **librarian** can change a member's National ID (BR-10 still applies). The change is logged with who made it and when. |

## Non-functional requirements
- Passwords are stored only as a strong salted hash (scrypt, bcrypt or argon2): never in plain text and never logged.
- National ID and phone are personal data. They are visible only to the member and to librarians, and never appear in logs.
- All traffic uses HTTPS. Login, registration, resend-verification and reset endpoints are rate-limited.
- All emails are sent in the user's chosen language (P001-FR01).

## Acceptance criteria
- **P002-AC1** — **Given** a new email and National ID, **when** I submit valid details, **then** my account is created as unverified, I'm logged in, and I receive a verification email.
- **P002-AC2** — **Given** an email already registered (in any letter case), **when** I register with it, **then** I see "An account with this email already exists."
- **P002-AC3** — **Given** a National ID already registered, **when** I register with it, **then** I see "An account with this National ID already exists."
- **P002-AC4** — **Given** a National ID with 13 digits or containing letters, **then** registration is rejected with a field error.
- **P002-AC5** — **Given** my email isn't verified, **when** I try to borrow, **then** I'm asked to verify first.
- **P002-AC6** — **Given** a wrong password, **when** I log in, **then** I see "Invalid email or password".
- **P002-AC7** — **Given** I request a password reset, **when** I use the link within 1 hour, **then** I can set a new password; using the same link again fails.
- **P002-AC8** — **Given** I'm not logged in, **when** I open the catalogue, **then** I can search and view books.
- **P002-AC9** — **Given** phone 01012345678 is already registered, **when** I register with it, **then** I see "An account with this phone number already exists."
- **P002-AC10** — **Given** I change my email, **then** I must verify the new email before I can borrow again.
- **P002-AC11** — **Given** 5 consecutive failed logins, **when** I log in with the correct password within 15 minutes, **then** I see "Invalid email or password"; after 15 minutes the correct password works.
- **P002-AC12** — **Given** my account's lock has expired, **when** I enter one wrong password, **then** the account isn't locked again.

## Assumptions
None open.

## Open questions
None open.

## Out of scope (v1)
- Social login, two-factor authentication, phone (SMS) verification.

## Change history
| Version | Date | Change |
|---------|------|--------|
| 0.1 | 2026-12-23 | Created. |
| 0.2 | 2026-12-23 | Renumbered to P002; owns BR-05 and BR-07. |
| 0.3 | 2026-12-23 | Product owner decisions: public browsing, email verification, password reset, phone and National ID fields, security defaults confirmed. BR-05 narrowed to borrowing; BR-10 added. New assumptions A1–A2 and question Q1. |
| 0.4 | 2026-12-23 | Product owner decisions: unique Egyptian phone (BR-11), link expiry, profile editing. No open items. |
| 0.5 | 2026-12-25 | Product owner decision: scrypt added to the accepted password hashes, to match T500-R9. |
| 0.6 | 2026-12-25 | Product owner decisions: generic message while locked (D15), 5 new attempts after a lock expires (D16). |
| 0.7 | 2026-12-28 | Product owner decision: a password reset clears a login lock (D17, FR16). |
| 0.8 | 2026-12-28 | Product owner decision: a password reset also verifies the email (D18, FR16). |
