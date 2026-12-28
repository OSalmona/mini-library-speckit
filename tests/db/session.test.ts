import { afterAll, expect, test } from "vitest";
import { db } from "@/server/db";
import { getSessionUser, refreshSession, signIn } from "@/server/services/auth";
import { browserOf, createAccount, newIp } from "../setup/accounts";

const MINUTE = 60_000;
afterAll(() => db.$disconnect());

/** Logs in, then leaves the session with this many minutes to live. */
async function sessionWith(minutes: number) {
  const account = await createAccount();
  await signIn({ email: account.email, password: account.password }, newIp());
  await db.session.updateMany({
    where: { userId: account.id },
    data: { expiresAt: new Date(Date.now() + minutes * MINUTE) },
  });
  const minutesLeft = async () => {
    const row = await db.session.findFirstOrThrow({ where: { userId: account.id } });
    return Math.round((row.expiresAt.getTime() - Date.now()) / MINUTE);
  };
  return { account, minutesLeft, browser: await browserOf(account.id) };
}

test("starts with 30 minutes", async () => {
  const account = await createAccount();
  await signIn({ email: account.email, password: account.password }, newIp());
  const row = await db.session.findFirstOrThrow({ where: { userId: account.id } });
  expect(row.expiresAt.getTime() - Date.now()).toBeGreaterThan(29 * MINUTE);
  expect(row.expiresAt.getTime() - Date.now()).toBeLessThanOrEqual(30 * MINUTE);
});

test("is refused after 30 idle minutes", async () => {
  const { browser } = await sessionWith(-1);
  expect(await getSessionUser(browser)).toBeNull();
});

test("reading alone doesn't extend it", async () => {
  const { minutesLeft, browser } = await sessionWith(5);
  expect(await getSessionUser(browser)).not.toBeNull();
  expect(await minutesLeft()).toBe(5);
});

test("an action extends it", async () => {
  const { minutesLeft, browser } = await sessionWith(5);
  await getSessionUser(browser, { extend: true });
  expect(await minutesLeft()).toBe(30);
});

test("a page visit extends it and renews the cookie", async () => {
  const { minutesLeft, browser } = await sessionWith(5);
  const cookies = await refreshSession(browser);
  expect(cookies.join()).toMatch(/session_token=.*Max-Age=1800/);
  expect(await minutesLeft()).toBe(30);
});

test("FR-029: holds only what pages need", async () => {
  const { account, browser } = await sessionWith(5);
  expect(await getSessionUser(browser)).toEqual({
    id: account.id,
    name: account.name,
    email: account.email,
    emailVerified: false,
    role: "MEMBER",
    locale: "ar",
  });
});
