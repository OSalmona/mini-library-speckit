import { createAccount, e2eLibrarian, e2eLoanedBook } from "./accounts";
import { createBookRow, createLoan } from "./books";

// Prepares the database for the browser tests. Safe to run again.
// playwright.config.ts runs it before it starts the app.

async function prepare() {
  const { hashPassword } = await import("better-auth/crypto");
  const { db } = await import("@/server/db");
  try {
    const { email, password } = e2eLibrarian;
    if (!(await db.user.findUnique({ where: { email } }))) {
      const { id } = await createAccount({ email, role: "LIBRARIAN", emailVerified: true });
      await db.account.updateMany({
        where: { userId: id },
        data: { password: await hashPassword(password) },
      });
    }
    if (!(await db.book.findUnique({ where: { isbn: e2eLoanedBook.isbn } }))) {
      const { copies } = await createBookRow(e2eLoanedBook, 1);
      await createLoan(copies[0]!.id);
    }
  } finally {
    await db.$disconnect();
  }
}

// It creates an account with a known password, so never outside a test database.
if (!new URL(process.env.DATABASE_URL ?? "postgresql://none/").pathname.endsWith("_test")) {
  throw new Error("Refusing to run: the database name must end in _test.");
}
void prepare(); // A failure ends the command with an error.
