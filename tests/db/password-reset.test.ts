import { afterAll, afterEach, beforeEach, expect, test, vi } from "vitest";
import { db } from "@/server/db";
import * as mailer from "@/server/email/send";
import {
  getSessionUser,
  requestPasswordReset,
  resetPassword,
  signIn,
} from "@/server/services/auth";
import { browserOf, createAccount, newIp } from "../setup/accounts";
import { linkIn, waitForEmail } from "../setup/inbox";

const OK = { ok: true, data: undefined };
const INVALID = { ok: false, error: "auth.linkInvalid" };
const password = "n3w-password";
let log = vi.spyOn(console, "info");
beforeEach(() => void (log = vi.spyOn(console, "info").mockImplementation(() => {})));
afterEach(() => vi.restoreAllMocks());
afterAll(() => db.$disconnect());

async function requestToken(email: string, count = 1) {
  expect(await requestPasswordReset({ email }, newIp())).toEqual(OK);
  return linkIn(await waitForEmail(email, count)).searchParams.get("token")!;
}

test("P002-AC7: the new password works, and everything old stops working", async () => {
  const account = await createAccount();
  await signIn({ email: account.email, password: account.password }, newIp());
  const oldBrowser = await browserOf(account.id);
  await db.user.update({
    where: { id: account.id },
    data: { failedLoginCount: 5, lockedUntil: new Date(Date.now() + 600_000) },
  });

  expect(await getSessionUser(oldBrowser)).not.toBeNull();
  const first = await requestToken(account.email);
  const second = await requestToken(account.email, 2);
  // Asking for a link doesn't clear the lock (FR-020).
  expect((await signIn(account, newIp())).ok).toBe(false);

  expect(await resetPassword({ token: second, password }, newIp())).toEqual(OK);
  expect(await db.user.findUnique({ where: { id: account.id } })).toMatchObject({
    failedLoginCount: 0, // P002-D17
    lockedUntil: null,
    emailVerified: true, // P002-D18
  });
  expect(await getSessionUser(oldBrowser)).toBeNull();
  expect((await signIn(account, newIp())).ok).toBe(false);
  expect((await signIn({ email: account.email, password }, newIp())).ok).toBe(true);

  for (const token of [first, second]) {
    expect(await resetPassword({ token, password }, newIp())).toEqual(INVALID);
  }
  const events = log.mock.calls.map(([line]) => JSON.parse(line));
  expect(events.filter((e) => e.event === "password-reset")).toMatchObject([
    { accountId: account.id },
  ]);
  expect(JSON.stringify(events)).not.toContain(second);
});

test("the email uses the account's language and states the limit", async () => {
  const { email } = await createAccount({ locale: "ar" });
  await requestPasswordReset({ email }, newIp());
  const message = await waitForEmail(email);
  expect(message.HTML).toContain('dir="rtl"');
  expect(message.Text).toContain("ساعة واحدة");
  expect(linkIn(message).pathname).toBe("/ar/reset-password");
});

test("gives the same result for an unknown email and for a failed email", async () => {
  const send = vi.spyOn(mailer, "sendEmail").mockResolvedValue({ ok: false });
  expect(await requestPasswordReset({ email: "nobody@example.com" }, newIp())).toEqual(OK);
  expect(send).not.toHaveBeenCalled();
  const { email } = await createAccount();
  expect(await requestPasswordReset({ email }, newIp())).toEqual(OK);
});

test("an expired or altered link changes nothing", async () => {
  const account = await createAccount();
  const token = await requestToken(account.email);
  const { expiresAt } = await db.verification.findFirstOrThrow({ where: { value: account.id } });
  expect((expiresAt.getTime() - Date.now()) / 60_000).toBeCloseTo(60, 0);

  await db.verification.updateMany({
    where: { value: account.id },
    data: { expiresAt: new Date(Date.now() - 1000) },
  });
  expect(await resetPassword({ token, password }, newIp())).toEqual(INVALID);
  expect(await resetPassword({ token: "nonsense", password }, newIp())).toEqual(INVALID);
  expect((await signIn(account, newIp())).ok).toBe(true);
});
