import { afterAll, afterEach, beforeEach, expect, test, vi } from "vitest";
import { db } from "@/server/db";
import * as mailer from "@/server/email/send";
import { register } from "@/server/services/auth";
import { newIdentity, newIp } from "../setup/accounts";
import { linkIn, waitForEmail } from "../setup/inbox";

const logs: unknown[] = [];
beforeEach(() => {
  logs.length = 0;
  for (const method of ["info", "error", "warn", "log"] as const) {
    vi.spyOn(console, method).mockImplementation((...args) => void logs.push(args));
  }
});
afterEach(() => vi.restoreAllMocks());
afterAll(() => db.$disconnect());

const input = (changes: object = {}) => ({ ...newIdentity(), locale: "en" as const, ...changes });

test("P002-AC1: creates an unverified member and sends the link", async () => {
  const details = input();
  expect(await register(details, newIp())).toEqual({ ok: true, data: undefined });

  const user = await db.user.findUniqueOrThrow({
    where: { email: details.email },
    include: { accounts: true, sessions: true },
  });
  expect(user).toMatchObject({
    name: details.name,
    phone: details.phone,
    nationalId: details.nationalId,
    emailVerified: false,
    role: "MEMBER",
    locale: "en",
  });
  expect(user.sessions).toHaveLength(1);
  expect(user.accounts[0]?.password).not.toContain(details.password);

  const email = await waitForEmail(details.email);
  expect(email.Subject).toBe("Confirm your email address");
  expect(linkIn(email).href).toMatch(/^http:\/\/localhost:3100\/en\/verify-email\?token=/);
});

test("the email is Arabic and right to left for an Arabic account", async () => {
  const details = input({ locale: "ar" });
  await register(details, newIp());
  const email = await waitForEmail(details.email);
  expect(email.HTML).toContain('dir="rtl"');
  expect(email.Text).toMatch(/٢٤ ساعة/);
  expect(linkIn(email).pathname).toBe("/ar/verify-email");
});

test("P002-AC2, AC3, AC9: names every detail that is taken", async () => {
  const first = input();
  await register(first, newIp());

  expect(await register({ ...first, email: first.email.toUpperCase() }, newIp())).toEqual({
    ok: false,
    error: "validation",
    fieldErrors: {
      email: ["auth.emailExists"],
      phone: ["auth.phoneExists"],
      nationalId: ["auth.nationalIdExists"],
    },
  });
  expect(await register(input({ phone: first.phone }), newIp())).toEqual({
    ok: false,
    error: "validation",
    fieldErrors: { phone: ["auth.phoneExists"] },
  });
});

test.each(["email", "phone", "nationalId"] as const)(
  "SC-003: 20 simultaneous registrations with one %s create one account",
  async (field) => {
    const shared = newIdentity()[field];
    const results = await Promise.all(
      Array.from({ length: 20 }, () => register(input({ [field]: shared }), newIp())),
    );
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    for (const result of results) {
      if (!result.ok) expect(result.fieldErrors).toEqual({ [field]: [`auth.${field}Exists`] });
    }
    expect(await db.user.count({ where: { [field]: shared } })).toBe(1);
  },
);

test("ignores a role in the input", async () => {
  const details = input({ role: "LIBRARIAN", emailVerified: true });
  await register(details, newIp());
  expect(await db.user.findUnique({ where: { email: details.email } })).toMatchObject({
    role: "MEMBER",
    emailVerified: false,
  });
});

test("succeeds when the email can't be sent, and logs nothing private", async () => {
  const send = vi.spyOn(mailer, "sendEmail").mockResolvedValue({ ok: false });
  const details = input();
  expect((await register(details, newIp())).ok).toBe(true);
  await register(details, newIp()); // duplicates must not be logged either
  await vi.waitFor(() => expect(send).toHaveBeenCalledOnce());

  const output = JSON.stringify(logs);
  for (const value of [details.email, details.phone, details.nationalId, details.password]) {
    expect(output).not.toContain(value);
  }
});
