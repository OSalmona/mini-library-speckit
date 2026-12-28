import { afterAll, expect, test } from "vitest";
import { auth, resetPasswordWith, withAuthEvents } from "@/server/auth";
import { db } from "@/server/db";
import { newIdentity } from "../setup/accounts";

// T500-Q1: every flow works through auth.api, with no HTTP route.

afterAll(() => db.$disconnect());

/** The cookies a browser would send back after this response. */
const cookiesFrom = (headers: Headers) =>
  new Headers({
    cookie: headers
      .getSetCookie()
      .map((cookie) => cookie.split(";")[0])
      .join("; "),
  });

async function signUp() {
  const identity = newIdentity();
  const { result, events } = await withAuthEvents(() =>
    auth.api.signUpEmail({ body: { ...identity, locale: "en" }, returnHeaders: true }),
  );
  const [event] = events;
  if (event?.type !== "verification-link") throw new Error("no verification link");
  return {
    ...identity,
    userId: event.userId,
    verifyToken: event.token,
    headers: cookiesFrom(result.headers),
    user: result.response.user,
  };
}

async function resetToken(email: string) {
  const { events } = await withAuthEvents(() =>
    auth.api.requestPasswordReset({ body: { email } }),
  );
  const [event] = events;
  if (event?.type !== "reset-link") throw new Error("no reset link");
  return event.token;
}

const session = (headers: Headers) =>
  auth.api.getSession({ headers, query: { disableRefresh: true } });

test("sign-up creates a session and never returns personal numbers", async () => {
  const account = await signUp();
  const current = await session(account.headers);
  expect(current?.user).toMatchObject({ id: account.userId, role: "MEMBER", locale: "en" });
  const returned = JSON.stringify([account.user, current]);
  expect(returned).not.toContain(account.phone);
  expect(returned).not.toContain(account.nationalId);
  expect(await db.session.findFirst({ where: { userId: account.userId } })).toMatchObject({
    ipAddress: "",
  });
});

test("sign-in and sign-out", async () => {
  const { email, password } = await signUp();
  const { headers } = await auth.api.signInEmail({
    body: { email, password },
    returnHeaders: true,
  });
  const cookies = cookiesFrom(headers);
  expect(await session(cookies)).not.toBeNull();
  await auth.api.signOut({ headers: cookies });
  expect(await session(cookies)).toBeNull();
});

test("a session refresh moves the expiry and renews the cookie", async () => {
  const { headers, userId } = await signUp();
  const soon = new Date(Date.now() + 60_000);
  await db.session.updateMany({ where: { userId }, data: { expiresAt: soon } });

  const refreshed = await auth.api.getSession({ headers, returnHeaders: true });
  expect(refreshed.headers.getSetCookie().join()).toContain("Max-Age=1800");
  const row = await db.session.findFirstOrThrow({ where: { userId } });
  expect(row.expiresAt.getTime()).toBeGreaterThan(Date.now() + 29 * 60_000);
});

test("verification changes the account once", async () => {
  const { verifyToken, userId } = await signUp();
  const verify = () =>
    withAuthEvents(() => auth.api.verifyEmail({ query: { token: verifyToken } }));
  expect((await verify()).events).toEqual([{ type: "email-verified", userId }]);
  expect((await verify()).events).toEqual([]);
});

test("resend", async () => {
  const { email, headers, userId } = await signUp();
  const { events } = await withAuthEvents(() =>
    auth.api.sendVerificationEmail({ body: { email }, headers }),
  );
  expect(events).toMatchObject([{ type: "verification-link", userId }]);
});

test("a reset changes everything together", async () => {
  const account = await signUp();
  const [first, second] = [await resetToken(account.email), await resetToken(account.email)];
  await db.user.update({
    where: { id: account.userId },
    data: { failedLoginCount: 5, lockedUntil: new Date(Date.now() + 60_000) },
  });

  const changes = { emailVerified: true, failedLoginCount: 0, lockedUntil: null };
  const newPassword = "n3w-password";
  expect(await resetPasswordWith({ token: first, newPassword }, changes)).toBe(account.userId);

  expect(await db.user.findUnique({ where: { id: account.userId } })).toMatchObject(changes);
  expect(await session(account.headers)).toBeNull();
  for (const token of [first, second]) {
    await expect(resetPasswordWith({ token, newPassword }, changes)).rejects.toThrow();
  }
  await auth.api.signInEmail({ body: { email: account.email, password: newPassword } });
});

test("a reset that fails partway changes nothing (T520-R5)", async () => {
  const account = await signUp();
  const token = await resetToken(account.email);
  // The database rejects this after the password was already changed.
  await expect(
    resetPasswordWith({ token, newPassword: "n3w-password" }, { failedLoginCount: -1 }),
  ).rejects.toThrow();

  expect(await session(account.headers)).not.toBeNull();
  await auth.api.signInEmail({ body: { email: account.email, password: account.password } });
  await expect(
    auth.api.signInEmail({ body: { email: account.email, password: "n3w-password" } }),
  ).rejects.toThrow();
  // The link still works.
  await resetPasswordWith({ token, newPassword: "n3w-password" }, { failedLoginCount: 0 });
});
