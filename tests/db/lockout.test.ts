import { afterAll, afterEach, beforeEach, expect, test, vi } from "vitest";
import { db } from "@/server/db";
import { recordFailedLogin } from "@/server/repositories/users";
import { signIn } from "@/server/services/auth";
import { createAccount, newIp } from "../setup/accounts";

const FAILURE = { ok: false, error: "auth.invalidCredentials" };
const log = vi.spyOn(console, "info");
beforeEach(() => void log.mockReset().mockImplementation(() => {}));
afterEach(() => vi.clearAllMocks());
afterAll(() => db.$disconnect());

type Account = Awaited<ReturnType<typeof createAccount>>;
const fail = ({ email }: Account) => signIn({ email, password: "wr0ng-password" }, newIp());
const succeed = ({ email, password }: Account) => signIn({ email, password }, newIp());
const state = ({ id }: Account) =>
  db.user.findUniqueOrThrow({
    where: { id },
    select: { failedLoginCount: true, lockedUntil: true },
  });
const lockEvents = () =>
  log.mock.calls.map(([line]) => JSON.parse(line)).filter((e) => e.event === "account-locked");

test("P002-AC11: the 5th failure locks the account for 15 minutes, and is logged once", async () => {
  const account = await createAccount();
  for (let i = 0; i < 4; i++) expect(await fail(account)).toEqual(FAILURE);
  expect(await state(account)).toEqual({ failedLoginCount: 4, lockedUntil: null });

  expect(await fail(account)).toEqual(FAILURE);
  const { lockedUntil } = await state(account);
  const minutes = (lockedUntil!.getTime() - Date.now()) / 60_000;
  expect(minutes).toBeGreaterThan(14.5);
  expect(minutes).toBeLessThan(15.5);

  // The correct password is refused too, and attempts change nothing.
  const locked = await state(account);
  expect(await succeed(account)).toEqual(FAILURE);
  await fail(account);
  expect(await state(account)).toEqual(locked);
  expect(lockEvents()).toMatchObject([{ accountId: account.id }]);
});

test("a success resets the count", async () => {
  const account = await createAccount({ failedLoginCount: 4 });
  expect((await succeed(account)).ok).toBe(true);
  expect(await state(account)).toEqual({ failedLoginCount: 0, lockedUntil: null });
});

test("P002-AC12: an expired lock gives 5 new attempts", async () => {
  const past = new Date(Date.now() - 1000);
  const account = await createAccount({ failedLoginCount: 5, lockedUntil: past });
  await fail(account);
  expect(await state(account)).toEqual({ failedLoginCount: 1, lockedUntil: null });

  const other = await createAccount({ failedLoginCount: 5, lockedUntil: past });
  expect((await succeed(other)).ok).toBe(true);
  expect(await state(other)).toEqual({ failedLoginCount: 0, lockedUntil: null });
});

test("simultaneous failures are all counted, and one of them locks", async () => {
  const account = await createAccount();
  const record = () => recordFailedLogin(account.id, { maxFailures: 5, lockMinutes: 15 });
  expect(await Promise.all([record(), record(), record()])).toEqual([false, false, false]);
  expect((await state(account)).failedLoginCount).toBe(3);

  const results = await Promise.all([record(), record(), record(), record()]);
  expect(results.filter(Boolean)).toHaveLength(1);
  expect((await state(account)).failedLoginCount).toBe(5);
});
