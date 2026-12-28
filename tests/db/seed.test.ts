import { spawnSync } from "node:child_process";
import { afterAll, beforeEach, expect, test } from "vitest";
import { db } from "@/server/db";
import { signIn } from "@/server/services/auth";
import { sampleBooks } from "../../prisma/sample-books";
import { createAccount, newIdentity, newIp } from "../setup/accounts";

beforeEach(async () => {
  await db.user.deleteMany({ where: { role: "LIBRARIAN" } });
});
afterAll(() => db.$disconnect());

/** Runs a real command. Settings given here win over a developer's .env. */
function run(command: string, settings: Partial<NodeJS.ProcessEnv>) {
  const { status, stdout, stderr } = spawnSync("pnpm", ["--silent", command], {
    encoding: "utf8",
    env: { ...process.env, ...settings },
  });
  return { status, output: stdout + stderr };
}
const seed = (details: Partial<ReturnType<typeof newIdentity>> = {}, locale = "") =>
  run("db:seed", {
    LIBRARIAN_NAME: details.name ?? "",
    LIBRARIAN_EMAIL: details.email ?? "",
    LIBRARIAN_PHONE: details.phone ?? "",
    LIBRARIAN_NATIONAL_ID: details.nationalId ?? "",
    LIBRARIAN_PASSWORD: details.password ?? "",
    LIBRARIAN_LOCALE: locale,
  });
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

const isbns = sampleBooks.map(({ isbn }) => isbn);
const samples = () =>
  db.book.findMany({
    where: { isbn: { in: isbns } },
    include: { copies: true, categories: true },
    orderBy: { isbn: "asc" },
  });

test("adds sample books in both languages, once (FR-022)", { timeout: 30_000 }, async () => {
  expect(run("db:seed:sample", {})).toMatchObject({
    status: 1,
    output: expect.stringContaining("pnpm db:seed"), // needs a librarian first
  });
  expect(await samples()).toEqual([]);

  await createAccount({ role: "LIBRARIAN" });
  expect(run("db:seed:sample", {})).toMatchObject({ status: 0 });
  const first = await samples();
  expect(first).toHaveLength(isbns.length);
  expect(first.some(({ title }) => /\p{Script=Arabic}/u.test(title))).toBe(true);
  expect(first.some(({ title }) => /[a-z]/i.test(title))).toBe(true);
  expect(first.every(({ copies, categories }) => copies.length + categories.length > 0)).toBe(true);

  expect(run("db:seed:sample", {})).toMatchObject({ status: 0 });
  expect(await samples()).toEqual(first);
});

test("never adds sample books in production", { timeout: 30_000 }, async () => {
  const before = await db.book.count();
  const { status, output } = run("db:seed:sample", { NODE_ENV: "production" });
  expect(status).toBe(1);
  expect(output).toMatch(/production/);
  expect(await db.book.count()).toBe(before);
});
