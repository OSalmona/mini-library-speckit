import { afterAll, expect, test } from "vitest";
import { db } from "@/server/db";
import { getSessionUser, signIn, signOut } from "@/server/services/auth";
import { browserOf, createAccount, newIp } from "../setup/accounts";

afterAll(() => db.$disconnect());

test("a correct password logs in, in any letter case of the email", async () => {
  const { id, email, password } = await createAccount({ locale: "en" });
  const result = await signIn({ email: email.toUpperCase(), password }, newIp());
  expect(result).toEqual({ ok: true, data: { locale: "en" } });
  expect(await getSessionUser(await browserOf(id))).toMatchObject({ id });
});

test("P002-AC6: every failure looks the same", async () => {
  const { id, email } = await createAccount();
  const failure = { ok: false, error: "auth.invalidCredentials" };
  expect(await signIn({ email, password: "wr0ng-password" }, newIp())).toEqual(failure);
  expect(await signIn({ email: "nobody@example.com", password: "x" }, newIp())).toEqual(failure);
  expect(await signIn({ email: "not an email", password: "x" }, newIp())).toEqual(failure);
  expect(await db.session.count({ where: { userId: id } })).toBe(0);
});

test("logout ends the session on the server", async () => {
  const { id, email, password } = await createAccount();
  await signIn({ email, password }, newIp());
  const before = await browserOf(id);
  await signOut(before);
  expect(await getSessionUser(before)).toBeNull();
  expect(await db.session.count({ where: { userId: id } })).toBe(0);
});

test("logout without a session does nothing", async () => {
  await expect(signOut(new Headers())).resolves.toBeUndefined();
});
