import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import { getCurrentAdapter, runWithTransaction } from "@better-auth/core/context";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import type { AppLocale } from "@/i18n/routing";
import { db } from "./db";
import { env } from "./env";

// Only services/auth.ts uses this file. No HTTP handler is mounted (T500-R2).

const MINUTE = 60;
const HOUR = 60 * MINUTE;

/** A link to email, with what is needed to address it. */
export type LinkEvent = {
  type: "verification-link" | "reset-link";
  userId: string;
  email: string;
  locale: AppLocale;
  token: string;
};

/** Something Better Auth did that the service must act on. */
export type AuthEvent =
  | LinkEvent
  | { type: "email-verified"; userId: string };

const outbox = new AsyncLocalStorage<AuthEvent[]>();

/**
 * Runs `fn` and returns what Better Auth did meanwhile. This file can't send
 * email (T310-R1), and sending must wait until after the commit (T210-R9).
 */
export async function withAuthEvents<T>(fn: () => Promise<T>) {
  const events: AuthEvent[] = [];
  const result = await outbox.run(events, fn);
  return { result, events };
}

const record = (event: AuthEvent) => void outbox.getStore()?.push(event);

const recordLink =
  (type: LinkEvent["type"]) =>
  async ({ user, token }: { user: { id: string; email: string }; token: string }) => {
    // Better Auth's callback types leave out our own fields.
    const { id: userId, email, locale } = user as typeof user & { locale: AppLocale };
    record({ type, userId, email, locale, token });
  };

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  // Registration and password reset are each one transaction (T520-R4).
  database: prismaAdapter(db, { provider: "postgresql", transaction: true }),
  telemetry: { enabled: false },
  // Its own messages can hold email addresses, so none is printed (FR-035).
  logger: { level: "error", log: () => console.error("Better Auth reported an error") },
  advanced: { ipAddress: { disableIpTracking: true } },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    resetPasswordTokenExpiresIn: HOUR, // P002-D13
    revokeSessionsOnPasswordReset: true, // P002-FR16
    sendResetPassword: recordLink("reset-link"),
  },
  emailVerification: {
    sendOnSignUp: true,
    expiresIn: 24 * HOUR, // P002-D13
    sendVerificationEmail: recordLink("verification-link"),
    // Runs only when the account changes, so a used link is recognisable.
    afterEmailVerification: async (user) =>
      record({ type: "email-verified", userId: user.id }),
  },
  // Every activity starts a new 30 minutes (P002-D10, specs/002 research R2).
  session: { expiresIn: 30 * MINUTE, updateAge: 0 },
  user: {
    additionalFields: {
      phone: { type: "string", required: true, unique: true, returned: false },
      nationalId: { type: "string", required: true, unique: true, returned: false },
      locale: { type: ["ar", "en"], required: true },
      // Never set by sign-up (P002-D11).
      role: {
        type: ["MEMBER", "LIBRARIAN"],
        required: false,
        defaultValue: "MEMBER",
        input: false,
      },
      failedLoginCount: {
        type: "number",
        required: false,
        defaultValue: 0,
        input: false,
        returned: false,
      },
      lockedUntil: { type: "date", required: false, input: false, returned: false },
    },
  },
  plugins: [nextCookies()], // must be last
});

/** Columns of the user that a password reset may change with the password. */
export type ResetUserChanges = {
  emailVerified?: boolean;
  failedLoginCount?: number;
  lockedUntil?: Date | null;
};

/**
 * Sets a new password from a reset link and, in the same transaction, applies
 * `changes` to the user and cancels their other reset links (T520-R5). Returns
 * the user's id. Throws Better Auth's APIError if the link isn't valid.
 */
export async function resetPasswordWith(
  input: { token: string; newPassword: string },
  changes: ResetUserChanges,
): Promise<string | undefined> {
  const { adapter, internalAdapter } = await auth.$context;
  return runWithTransaction(adapter, async () => {
    const link = await internalAdapter.findVerificationValue(`reset-password:${input.token}`);
    await auth.api.resetPassword({ body: input });
    if (!link) return undefined;

    const tx = await getCurrentAdapter(adapter);
    await tx.update({
      model: "user",
      where: [{ field: "id", value: link.value }],
      update: changes,
    });
    // The table holds only reset links, with the user's id as their value.
    await tx.deleteMany({
      model: "verification",
      where: [{ field: "value", value: link.value }],
    });
    return link.value;
  });
}
