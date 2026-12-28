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
import { sampleBooks } from "./sample-books";

// Creates the first librarian (P002-D11, T500-R10): pnpm db:seed
// Safe to run again: it does nothing once there is a librarian.
// With --sample-books it adds books for development instead (T400-R8):
// pnpm db:seed:sample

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

/** Books that already exist are skipped, so this is safe to run again too. */
async function seedSampleBooks() {
  if (process.env.NODE_ENV === "production") {
    throw new SetupError("Sample books can't be added in production.");
  }
  const { db } = await import("@/server/db");
  const { createBook } = await import("@/server/services/books");
  try {
    const librarian = await db.user.findFirst({ where: { role: "LIBRARIAN" } });
    if (!librarian) throw new SetupError("Create the librarian first: pnpm db:seed");
    let added = 0;
    for (const { categories, ...book } of sampleBooks) {
      const input = { ...book, categoryIds: [], newCategories: categories };
      if ((await createBook(librarian, input)).ok) added++;
    }
    return `Sample books added: ${added}. Already there: ${sampleBooks.length - added}.`;
  } finally {
    await db.$disconnect();
  }
}

async function seedLibrarian() {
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

async function seed() {
  if (existsSync(".env")) process.loadEnvFile(".env");
  return process.argv.includes("--sample-books") ? seedSampleBooks() : seedLibrarian();
}

seed().then(
  (message) => console.log(message),
  (error: unknown) => {
    // Other errors can hold the values, so only their type is shown.
    console.error(
      error instanceof SetupError
        ? error.message
        : `Nothing more was added: ${error instanceof Error ? error.name : "unknown error"}`,
    );
    process.exitCode = 1;
  },
);
