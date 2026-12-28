import { afterAll, afterEach, expect, test, vi } from "vitest";
import { db } from "@/server/db";
import { countAttempt } from "@/server/repositories/auth-rate-limit";
import {
  register,
  requestPasswordReset,
  resendVerification,
  resetPassword,
  signIn,
} from "@/server/services/auth";
import { createAccount, newIdentity, newIp } from "../setup/accounts";

const LIMITED = { ok: false, error: "auth.tooManyAttempts" };
const MINUTE = 60_000;
const log = vi.spyOn(console, "info").mockImplementation(() => {});
afterEach(() => vi.clearAllMocks());
afterAll(() => db.$disconnect());

/** Leaves room for exactly one more attempt. */
const fill = (flow: string, clientIp: string, limit: number, windowStart = new Date()) =>
  db.authRateLimit.create({ data: { flow, clientIp, windowStart, attempts: limit - 1 } });

const visitor = {
  id: "none",
  name: "Mona",
  email: "nobody@example.com",
  emailVerified: true,
  role: "MEMBER",
  locale: "en",
} as const;

// T510-R5
test.each([
  ["login", 20, 5, (ip: string) => signIn({ email: "nobody@example.com", password: "x" }, ip)],
  ["register", 20, 60, (ip: string) => register({ ...newIdentity(), locale: "en" }, ip)],
  ["resend-verification", 5, 60, (ip: string) => resendVerification(visitor, ip)],
  ["request-reset", 5, 60, (ip: string) => requestPasswordReset({ email: "nobody@example.com" }, ip)],
  ["set-password", 10, 60, (ip: string) => resetPassword({ token: "x", password: "passw0rd" }, ip)],
])("%s allows %i attempts in %i minutes", async (flow, limit, minutes, attempt) => {
  const ip = newIp();
  await fill(flow, ip, limit);
  expect(await attempt(ip)).not.toEqual(LIMITED);
  expect(await attempt(ip)).toEqual(LIMITED);
  expect(JSON.parse(log.mock.lastCall![0])).toMatchObject({ event: "limit-reached", flow });
  expect(JSON.stringify(log.mock.calls)).not.toContain(ip);

  // Still limited just before the window ends, and open again after it.
  const start = (age: number) =>
    db.authRateLimit.update({
      where: { flow_clientIp: { flow, clientIp: ip } },
      data: { windowStart: new Date(Date.now() - age) },
    });
  await start(minutes * MINUTE - 5000);
  expect(await attempt(ip)).toEqual(LIMITED);
  await start(minutes * MINUTE + 1000);
  expect(await attempt(ip)).not.toEqual(LIMITED);
});

test("limits even a correct password, and leaves the account alone", async () => {
  const account = await createAccount();
  const ip = newIp();
  await fill("login", ip, 21);
  expect(await signIn({ email: account.email, password: account.password }, ip)).toEqual(LIMITED);
  expect(await signIn({ email: account.email, password: "wr0ng" }, ip)).toEqual(LIMITED);
  expect((await db.user.findUniqueOrThrow({ where: { id: account.id } })).failedLoginCount).toBe(0);
});

test("counts simultaneous attempts, per flow and address", async () => {
  const ip = newIp();
  const counts = await Promise.all(
    Array.from({ length: 10 }, () => countAttempt("login", ip, 5)),
  );
  expect(counts.sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  expect(await countAttempt("register", ip, 5)).toBe(1);
  expect(await countAttempt("login", newIp(), 5)).toBe(1);
});

test("attempts without an address share one counter", async () => {
  await db.authRateLimit.deleteMany({ where: { clientIp: "unknown" } });
  await fill("login", "unknown", 21);
  expect(await signIn({ email: "nobody@example.com", password: "x" }, "unknown")).toEqual(LIMITED);
  await db.authRateLimit.deleteMany({ where: { clientIp: "unknown" } });
});

test("T510-R9: deletes addresses after 24 hours", async () => {
  const [old, recent] = [newIp(), newIp()];
  const hoursAgo = (hours: number) => new Date(Date.now() - hours * 60 * MINUTE);
  await fill("login", old, 5, hoursAgo(25));
  await fill("login", recent, 5, hoursAgo(23));
  await signIn({ email: "nobody@example.com", password: "x" }, newIp());
  const rows = await db.authRateLimit.findMany({ where: { clientIp: { in: [old, recent] } } });
  expect(rows.map((row) => row.clientIp)).toEqual([recent]);
});
