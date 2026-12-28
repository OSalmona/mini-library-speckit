import { randomUUID } from "node:crypto";
import { afterAll, expect, test } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { newIdentity } from "../setup/accounts";

afterAll(() => db.$disconnect());

function create(changes: Partial<Prisma.UserUncheckedCreateInput> = {}) {
  const { name, email, phone, nationalId } = newIdentity();
  return db.user.create({
    data: { id: randomUUID(), name, email, phone, nationalId, ...changes },
  });
}

test("a new account is an unverified Arabic-speaking member", async () => {
  expect(await create()).toMatchObject({
    emailVerified: false,
    role: "MEMBER",
    locale: "ar",
    failedLoginCount: 0,
    lockedUntil: null,
  });
});

test("BR-07: the email is unique in any letter case", async () => {
  const { email } = await create();
  await expect(create({ email: email.toUpperCase() })).rejects.toMatchObject({ code: "P2002" });
});

test("BR-10, BR-11: the National ID and phone are unique", async () => {
  const { nationalId, phone } = await create();
  await expect(create({ nationalId })).rejects.toMatchObject({ code: "P2002" });
  await expect(create({ phone })).rejects.toMatchObject({ code: "P2002" });
});

test.each([
  ["user_phone_format", { phone: "01312345678" }],
  ["user_phone_format", { phone: "٠١٠١٢٣٤٥٦٧٨" }],
  ["user_national_id_format", { nationalId: "2900101123456" }],
  ["user_national_id_format", { nationalId: "2900101123456a" }],
  ["user_failed_login_count_not_negative", { failedLoginCount: -1 }],
])("%s rejects %j", async (constraint, changes) => {
  await expect(create(changes)).rejects.toThrow(constraint);
});

test("an attempt counter is above zero", async () => {
  await expect(
    db.authRateLimit.create({
      data: { flow: "login", clientIp: "constraint-test", windowStart: new Date(), attempts: 0 },
    }),
  ).rejects.toThrow("auth_rate_limit_attempts_positive");
});
