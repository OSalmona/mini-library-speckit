import { createHmac, randomInt, randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import type { Prisma } from "@/generated/prisma/client";

const digits = (length: number) =>
  Array.from({ length }, () => randomInt(10)).join("");

/** Valid registration details that no other test uses. */
export function newIdentity() {
  return {
    name: "Mona Ali",
    email: `mona-${randomUUID()}@example.com`,
    phone: `010${digits(8)}`,
    nationalId: digits(14),
    password: "passw0rd-private",
  };
}

/** An address with its own rate-limit counters. */
export const newIp = () =>
  `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`;

/** Creates an account directly in the database, with a password that works. */
export async function createAccount(
  changes: Partial<Prisma.UserUncheckedCreateInput> = {},
) {
  const { db } = await import("@/server/db");
  const { password, ...identity } = newIdentity();
  const id = randomUUID();
  const user = await db.user.create({
    data: {
      id,
      ...identity,
      accounts: {
        create: {
          id: randomUUID(),
          accountId: id,
          providerId: "credential",
          password: await hashPassword(password),
          updatedAt: new Date(),
        },
      },
      ...changes,
    },
  });
  return { ...user, password };
}

/** The headers sent by a browser that holds the user's newest session cookie. */
export async function browserOf(userId: string): Promise<Headers> {
  const { db } = await import("@/server/db");
  const { token } = await db.session.findFirstOrThrow({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
  // Signed the way Better Auth signs it.
  const signature = createHmac("sha256", process.env.BETTER_AUTH_SECRET!)
    .update(token)
    .digest("base64");
  return new Headers({
    cookie: `better-auth.session_token=${encodeURIComponent(`${token}.${signature}`)}`,
  });
}

/** The librarian of the browser tests. tests/setup/e2e-librarian.ts creates it. */
export const e2eLibrarian = {
  email: "librarian@e2e.example.com",
  password: "librarian-e2e-1",
};

/** A book with one copy, which is always on loan. */
export const e2eLoanedBook = { isbn: "9780000000002", title: "Always on loan" };
