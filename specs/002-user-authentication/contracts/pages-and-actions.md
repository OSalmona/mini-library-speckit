# Contract: Pages, Actions and Emails

All addresses start with `/ar` or `/en`.

## Pages

| Address | Shows | If logged in |
|---------|-------|--------------|
| `/register` | Registration form | Go to the home page |
| `/login?returnTo=` | Login form, with links to registration and forgotten password | Go to the home page |
| `/forgot-password` | Email form | Shown |
| `/reset-password?token=` | New password form | Shown |
| `/verify-email?token=` | **Confirm** button | Shown |

- Opening a page never changes an account (T300-R12). A missing or malformed token shows the "no longer valid" message.
- The two token pages send their address to no other site and are not indexed, so the token doesn't leak through links. The policy is `same-origin`, because `no-referrer` also hides the origin that Server Actions check.
- The header shows **Log in** and **Register** to visitors, and **Log out** to logged-in users. Its login link carries the current address, except from the auth pages.
- Unverified users see the verification notice with **Resend email** below the header on every page.
- Two test-only pages (`page.e2e.tsx`) prove the login-only and librarian-only checks.

## Actions

All are in `src/actions/auth.ts` and return `ActionResult` from phase 01. Failed form results also carry `values`, without passwords.

| Action | Access | Input | On success |
|--------|--------|-------|------------|
| `registerAction` | Public | `name`, `email`, `phone`, `nationalId`, `password`, `confirmPassword`, `locale`, `returnTo` | Logged in; go to `returnTo` |
| `loginAction` | Public | `email`, `password`, `locale`, `returnTo` | Logged in; go to `returnTo` |
| `logoutAction` | Public: does nothing if logged out | `locale` | Home page |
| `verifyEmailAction` | Public: the token is the permission | `token` | Success message |
| `resendVerificationAction` | `requireMember` | `locale`, `returnTo` | "Email sent" |
| `requestPasswordResetAction` | Public | `email` | The FR-019 message |
| `resetPasswordAction` | Public: the token is the permission | `token`, `password`, `confirmPassword` | Success message with a login link |

`setLocaleAction` in `src/actions/locale.ts` also saves the language on the account when someone is logged in. This ends the exception approved in phase 01.

Actions that change what other parts of the page show (`verifyEmailAction`, `loginAction`, `logoutAction`, `registerAction`) revalidate the layout on success (T300-R8).

**Language at login** (FR-037): if the browser has no language cookie, `loginAction` sets it from the account and opens `returnTo` in that language. Otherwise it changes neither.

## Error keys

| Key | When |
|-----|------|
| `validation` | Input is invalid; see `fieldErrors` |
| `auth.emailExists`, `auth.phoneExists`, `auth.nationalIdExists` | Field errors for duplicates; several can appear together |
| `auth.invalidCredentials` | Any failed login: wrong password, unknown email or locked account |
| `auth.tooManyAttempts` | A limit is exceeded |
| `auth.linkInvalid` | A link is used, expired or altered |
| `auth.alreadyVerified` | Resend for an account that is already verified |
| `auth.emailNotSent` | Resend failed to send |

## Emails

Templates `verify-email` and `reset-password` in `src/server/email/templates/`, each with a subject, HTML and plain text in both languages (T600-R3). They use the account's language, state how long the link lasts, and link to:

- `{BETTER_AUTH_URL}/{locale}/verify-email?token=…`
- `{BETTER_AUTH_URL}/{locale}/reset-password?token=…`
