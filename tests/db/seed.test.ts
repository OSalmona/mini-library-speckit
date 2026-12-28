import { spawnSync } from "node:child_process";
import { afterAll, beforeEach, expect, test } from "vitest";
import { db } from "@/server/db";
import { signIn } from "@/server/services/auth";
import { createAccount, newIdentity, newIp } from "../setup/accounts";

beforeEach(async () => {
  await db.user.deleteMany({ where: { role: "LIBRARIAN" } });
});
afterAll(() => db.$disconnect());

/** Runs the real command. Settings given here win over a developer's .env. */
function seed(details: Partial<ReturnType<typeof newIdentity>> = {}, locale = "") {
  const { status, stdout, stderr } = spawnSync("pnpm", ["--silent", "db:seed"], {
    encoding: "utf8",
    env: {
      ...process.env,
      LIBRARIAN_NAME: details.name ?? "",
      LIBRARIAN_EMAIL: details.email ?? "",
      LIBRARIAN_PHONE: details.phone ?? "",
      LIBRARIAN_NATIONAL_ID: details.nationalId ?? "",
      LIBRARIAN_PASSWORD: details.password ?? "",
      LIBRARIAN_LOCALE: locale,
    },
  });
  return { status, output: stdout + stderr };
}
const librarians = () => db.user.findMany({ where: { role: "LIBRARIAN" } });

test("creates one verified librarian who can log in, once", { timeout: 30_000 }, async () => {
  const details = newIdentity();
  const first = seed(details);
  expect(first).toMatchObject({ status: 0 });
  const [librarian] = await librarians();
  expect(librarian).toMatchObject({
    email: details.email,
    emailVerified: true,
    role: "LIBRARIAN",
    locale: "ar",
  });
  expect((await signIn(details, newIp())).ok).toBe(true);

  const second = seed(newIdentity());
  expect(second).toMatchObject({ status: 0 });
  expect(await librarians()).toHaveLength(1);
  for (const value of [details.email, details.phone, details.nationalId, details.password]) {
    expect(first.output + second.output).not.toContain(value);
  }
});

test("names bad settings without their values", { timeout: 30_000 }, async () => {
  const { status, output } = seed({ ...newIdentity(), phone: "bad-phone", password: "" }, "fr");
  expect(status).toBe(1);
  expect(output).toMatch(/LIBRARIAN_PHONE/);
  expect(output).toMatch(/LIBRARIAN_PASSWORD/);
  expect(output).toMatch(/LIBRARIAN_LOCALE/);
  expect(output).not.toMatch(/LIBRARIAN_EMAIL|bad-phone/);
  expect(await librarians()).toEqual([]);
});

test("fails clearly when a member has the email", { timeout: 30_000 }, async () => {
  const member = await createAccount();
  const { status, output } = seed({ ...newIdentity(), email: member.email });
  expect(status).toBe(1);
  expect(output).toMatch(/LIBRARIAN_EMAIL already belongs to another account/);
  expect(output).not.toContain(member.email);
  expect(await librarians()).toEqual([]);
});
