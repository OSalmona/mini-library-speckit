import { afterAll, afterEach, expect, test, vi } from "vitest";
import { auth, withAuthEvents } from "@/server/auth";
import { db } from "@/server/db";
import * as mailer from "@/server/email/send";
import { resendVerification, verifyEmail } from "@/server/services/auth";
import { createAccount, newIp } from "../setup/accounts";
import { linkIn, waitForEmail } from "../setup/inbox";

const INVALID = { ok: false, error: "auth.linkInvalid" };
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
afterAll(() => db.$disconnect());

async function tokenFor(email: string) {
  const { events } = await withAuthEvents(() =>
    auth.api.sendVerificationEmail({ body: { email } }),
  );
  const [event] = events;
  if (event?.type !== "verification-link") throw new Error("no link");
  return event.token;
}
const isVerified = async (id: string) =>
  (await db.user.findUniqueOrThrow({ where: { id } })).emailVerified;

test("a link verifies the account once", async () => {
  const { id, email } = await createAccount();
  const token = await tokenFor(email);
  expect(await verifyEmail(token)).toEqual({ ok: true, data: undefined });
  expect(await isVerified(id)).toBe(true);
  expect(await verifyEmail(token)).toEqual(INVALID);
});

test("an altered link does nothing", async () => {
  const { id, email } = await createAccount();
  const [header, , signature] = (await tokenFor(email)).split(".");
  const payload = Buffer.from(JSON.stringify({ email, exp: 9_999_999_999 })).toString("base64url");
  expect(await verifyEmail(`${header}.${payload}.${signature}`)).toEqual(INVALID);
  expect(await verifyEmail("nonsense")).toEqual(INVALID);
  expect(await isVerified(id)).toBe(false);
});

test("a link works for 24 hours", async () => {
  const { id, email } = await createAccount();
  const token = await tokenFor(email);
  const HOUR = 3_600_000;
  vi.useFakeTimers({ now: Date.now() + 24 * HOUR + 1000, toFake: ["Date"] });
  expect(await verifyEmail(token)).toEqual(INVALID);
  expect(await isVerified(id)).toBe(false);
  vi.setSystemTime(Date.now() - 60_000);
  expect((await verifyEmail(token)).ok).toBe(true);
});

const asUser = (account: Awaited<ReturnType<typeof createAccount>>) => ({
  id: account.id,
  name: account.name,
  email: account.email,
  emailVerified: account.emailVerified,
  role: account.role,
  locale: account.locale,
});

test("resend sends a link in the account's language", async () => {
  const account = await createAccount({ locale: "ar" });
  expect((await resendVerification(asUser(account), newIp())).ok).toBe(true);
  const link = linkIn(await waitForEmail(account.email));
  expect(link.pathname).toBe("/ar/verify-email");
  expect((await verifyEmail(link.searchParams.get("token")!)).ok).toBe(true);
});

test("resend for a verified account sends nothing", async () => {
  const send = vi.spyOn(mailer, "sendEmail");
  const failure = { ok: false, error: "auth.alreadyVerified" };
  const verified = await createAccount({ emailVerified: true });
  expect(await resendVerification(asUser(verified), newIp())).toEqual(failure);
  // Verified in another tab since the page was loaded.
  const stale = { ...asUser(verified), emailVerified: false };
  expect(await resendVerification(stale, newIp())).toEqual(failure);
  expect(send).not.toHaveBeenCalled();
});

test("resend reports an email that can't be sent", async () => {
  vi.spyOn(mailer, "sendEmail").mockResolvedValue({ ok: false });
  expect(await resendVerification(asUser(await createAccount()), newIp())).toEqual({
    ok: false,
    error: "auth.emailNotSent",
  });
});
