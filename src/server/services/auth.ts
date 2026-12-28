import "server-only";
import { isAPIError } from "better-auth/api";
import { hashPassword } from "better-auth/crypto";
import type { AppLocale } from "@/i18n/routing";
import type { ActionResult, FieldErrors } from "@/lib/action-result";
import { auth, type AuthEvent, resetPasswordWith, withAuthEvents } from "@/server/auth";
import { type SendEmailResult, sendEmail } from "@/server/email/send";
import { resetPasswordTemplate } from "@/server/email/templates/reset-password";
import { verifyEmailTemplate } from "@/server/email/templates/verify-email";
import { env } from "@/server/env";
import { countAttempt, deleteExpiredAttempts } from "@/server/repositories/auth-rate-limit";
import {
  findLoginState,
  findTakenIdentity,
  recordFailedLogin,
  resetFailedLogins,
} from "@/server/repositories/users";
import { logSecurityEvent } from "@/server/security-log";

/** Attempts per address (T510-R5). */
const LIMITS = {
  login: { attempts: 20, minutes: 5 },
  register: { attempts: 20, minutes: 60 },
  "resend-verification": { attempts: 5, minutes: 60 },
  "request-reset": { attempts: 5, minutes: 60 },
  "set-password": { attempts: 10, minutes: 60 },
};

/** P002-D9 */
const LOCKOUT = { maxFailures: 5, lockMinutes: 15 };

/** The logged-in user, as pages and actions see them. Never their phone or National ID. */
export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: "MEMBER" | "LIBRARIAN";
  locale: AppLocale;
};

const OK = { ok: true, data: undefined } as const;
const failure = (error: string) => ({ ok: false, error }) as const;
const TOO_MANY = failure("auth.tooManyAttempts");
const INVALID_CREDENTIALS = failure("auth.invalidCredentials");

/** Counts the attempt first, before anything looks at an account (T510-R4). */
async function withinLimit(flow: keyof typeof LIMITS, clientIp: string): Promise<boolean> {
  const { attempts, minutes } = LIMITS[flow];
  const count = await countAttempt(flow, clientIp, minutes);
  await deleteExpiredAttempts();
  if (count <= attempts) return true;
  logSecurityEvent({ event: "limit-reached", flow });
  return false;
}

const PAGES = {
  "verification-link": { path: "verify-email", template: verifyEmailTemplate },
  "reset-link": { path: "reset-password", template: resetPasswordTemplate },
};

/** Emails the link that Better Auth created, if it created one. */
async function sendLink(events: AuthEvent[]): Promise<SendEmailResult | undefined> {
  const event = events.find((candidate) => candidate.type !== "email-verified");
  if (!event) return undefined;
  const { path, template } = PAGES[event.type];
  // The account's language, not the page's (FR-033).
  const url = new URL(`/${event.locale}/${path}`, env.BETTER_AUTH_URL);
  url.searchParams.set("token", event.token);
  return sendEmail({
    to: event.email,
    accountId: event.userId,
    ...template(event.locale, url.href),
  });
}

export type RegisterInput = {
  name: string;
  email: string;
  phone: string;
  nationalId: string;
  password: string;
  locale: AppLocale;
};

/** Field errors for every detail that already has an account. */
async function duplicateErrors(input: RegisterInput): Promise<FieldErrors | undefined> {
  const taken = await findTakenIdentity(input);
  const errors: FieldErrors = {};
  if (taken.email) errors.email = ["auth.emailExists"];
  if (taken.phone) errors.phone = ["auth.phoneExists"];
  if (taken.nationalId) errors.nationalId = ["auth.nationalIdExists"];
  return Object.keys(errors).length > 0 ? errors : undefined;
}

/** Creates an unverified member and logs them in (P002-FR01 to FR06). */
export async function register(input: RegisterInput, clientIp: string): Promise<ActionResult> {
  if (!(await withinLimit("register", clientIp))) return TOO_MANY;

  const duplicates = await duplicateErrors(input);
  if (duplicates) return { ...failure("validation"), fieldErrors: duplicates };

  const { name, email, phone, nationalId, password, locale } = input;
  try {
    const { events } = await withAuthEvents(() =>
      auth.api.signUpEmail({ body: { name, email, phone, nationalId, password, locale } }),
    );
    // Not awaited: the user needn't wait, and can press Resend (T600-R5).
    void sendLink(events);
    return OK;
  } catch (error) {
    // Better Auth hides which unique index refused a simultaneous registration.
    const lostRace = await duplicateErrors(input);
    if (lostRace) return { ...failure("validation"), fieldErrors: lostRace };
    throw error;
  }
}

/** Every failure gives the same result, whatever the reason (P002-D15). */
export async function signIn(
  { email, password }: { email: string; password: string },
  clientIp: string,
): Promise<ActionResult<{ locale: AppLocale }>> {
  if (!(await withinLimit("login", clientIp))) return TOO_MANY;

  const account = await findLoginState(email);
  if (account?.locked) {
    // Takes as long as checking a password, so the lock doesn't show.
    await hashPassword(password);
    return INVALID_CREDENTIALS;
  }

  try {
    const { user } = await auth.api.signInEmail({ body: { email, password } });
    await resetFailedLogins(user.id);
    return { ok: true, data: { locale: (user as typeof user & CurrentUser).locale } };
  } catch (error) {
    if (!isAPIError(error) || error.statusCode >= 500) throw error;
    if (account && (await recordFailedLogin(account.id, LOCKOUT))) {
      logSecurityEvent({ event: "account-locked", accountId: account.id });
    }
    return INVALID_CREDENTIALS;
  }
}

export async function signOut(headers: Headers): Promise<void> {
  await auth.api.signOut({ headers });
}

export async function verifyEmail(token: string): Promise<ActionResult> {
  try {
    const { events } = await withAuthEvents(() => auth.api.verifyEmail({ query: { token } }));
    // A used link succeeds too, but changes nothing (specs/002 research R4).
    if (events.some((event) => event.type === "email-verified")) return OK;
  } catch (error) {
    if (!isAPIError(error) || error.statusCode >= 500) throw error;
  }
  return failure("auth.linkInvalid");
}

export async function resendVerification(
  user: CurrentUser,
  clientIp: string,
): Promise<ActionResult> {
  if (!(await withinLimit("resend-verification", clientIp))) return TOO_MANY;
  if (user.emailVerified) return failure("auth.alreadyVerified");

  const { events } = await withAuthEvents(() =>
    auth.api.sendVerificationEmail({ body: { email: user.email } }),
  );
  const sent = await sendLink(events);
  // No link means the account was verified a moment ago.
  if (!sent) return failure("auth.alreadyVerified");
  return sent.ok ? OK : failure("auth.emailNotSent");
}

/** Gives the same result for every address, known or not (FR-019). */
export async function requestPasswordReset(
  { email }: { email: string },
  clientIp: string,
): Promise<ActionResult> {
  if (!(await withinLimit("request-reset", clientIp))) return TOO_MANY;
  const { events } = await withAuthEvents(() =>
    auth.api.requestPasswordReset({ body: { email } }),
  );
  // Not awaited: waiting would show that the account exists (research R3).
  void sendLink(events);
  return OK;
}

/** Sets a new password and ends every session (P002-FR16). */
export async function resetPassword(
  { token, password }: { token: string; password: string },
  clientIp: string,
): Promise<ActionResult> {
  if (!(await withinLimit("set-password", clientIp))) return TOO_MANY;
  try {
    const accountId = await resetPasswordWith(
      { token, newPassword: password },
      // P002-D17, and P002-D18: the link proved that the address is theirs.
      { failedLoginCount: 0, lockedUntil: null, emailVerified: true },
    );
    if (accountId) logSecurityEvent({ event: "password-reset", accountId });
    return OK;
  } catch (error) {
    if (!isAPIError(error) || error.statusCode >= 500) throw error;
    return failure("auth.linkInvalid");
  }
}

/** Reads the session. Only `extend` starts a new 30 minutes, and it sets a cookie. */
export async function getSessionUser(
  headers: Headers,
  { extend = false }: { extend?: boolean } = {},
): Promise<CurrentUser | null> {
  const session = await auth.api.getSession({ headers, query: { disableRefresh: !extend } });
  if (!session) return null;
  const { id, name, email, emailVerified, role, locale } = session.user as CurrentUser;
  return { id, name, email, emailVerified, role, locale };
}

/** Starts a new 30 minutes, and returns the Set-Cookie values to send. */
export async function refreshSession(headers: Headers): Promise<string[]> {
  const { headers: response } = await auth.api.getSession({ headers, returnHeaders: true });
  return response.getSetCookie();
}
