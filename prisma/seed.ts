import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { hashPassword } from "better-auth/crypto";
import { z } from "zod";
import { routing } from "@/i18n/routing";
import {
  emailField,
  nameField,
  nationalIdField,
  newPasswordField,
  phoneField,
} from "@/lib/schemas/auth";

// Creates the first librarian (P002-D11, T500-R10): pnpm db:seed
// Safe to run again: it does nothing once there is a librarian.

const settings = z.object({
  LIBRARIAN_NAME: nameField,
  LIBRARIAN_EMAIL: emailField,
  LIBRARIAN_PHONE: phoneField,
  LIBRARIAN_NATIONAL_ID: nationalIdField,
  LIBRARIAN_PASSWORD: newPasswordField,
  LIBRARIAN_LOCALE: z.preprocess(
    (value) => value || routing.defaultLocale,
    z.enum(routing.locales),
  ),
});

/** A problem to show as it is, without a stack trace. */
class SetupError extends Error {}

async function seed() {
  if (existsSync(".env")) process.loadEnvFile(".env");
  // These read the settings when they load, so they must come after .env.
  const { db } = await import("@/server/db");
  const { findTakenIdentity } = await import("@/server/repositories/users");

  try {
    if ((await db.user.count({ where: { role: "LIBRARIAN" } })) > 0) {
      return "A librarian already exists. Nothing was changed.";
    }

    const parsed = settings.safeParse(process.env);
    if (!parsed.success) {
      // Names only: the values are private.
      const names = new Set(parsed.error.issues.map(({ path }) => path.join(".")));
      throw new SetupError(`Missing or invalid settings: ${[...names].join(", ")}`);
    }
    const {
      LIBRARIAN_NAME: name,
      LIBRARIAN_EMAIL: email,
      LIBRARIAN_PHONE: phone,
      LIBRARIAN_NATIONAL_ID: nationalId,
      LIBRARIAN_PASSWORD: password,
      LIBRARIAN_LOCALE: locale,
    } = parsed.data;

    const taken = await findTakenIdentity({ email, phone, nationalId });
    const conflicts = [
      taken.email && "LIBRARIAN_EMAIL",
      taken.phone && "LIBRARIAN_PHONE",
      taken.nationalId && "LIBRARIAN_NATIONAL_ID",
    ].filter(Boolean);
    if (conflicts.length > 0) {
      throw new SetupError(`${conflicts.join(", ")} already belongs to another account.`);
    }

    const id = randomUUID();
    // One nested write, so both rows are created or neither is.
    await db.user.create({
      data: {
        id,
        name,
        email,
        phone,
        nationalId,
        locale,
        role: "LIBRARIAN",
        emailVerified: true,
        accounts: {
          create: {
            id: randomUUID(),
            accountId: id,
            providerId: "credential",
            password: await hashPassword(password),
          },
        },
      },
    });
    return "The librarian account was created.";
  } finally {
    await db.$disconnect();
  }
}

seed().then(
  (message) => console.log(message),
  (error: unknown) => {
    // Other errors can hold the values, so only their type is shown.
    console.error(
      error instanceof SetupError
        ? error.message
        : `The librarian wasn't created: ${error instanceof Error ? error.name : "unknown error"}`,
    );
    process.exitCode = 1;
  },
);
