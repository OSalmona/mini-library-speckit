import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

/** Resets the test database once per run (T400-R11). */
export default function setup() {
  const url = parseEnv(readFileSync(".env.test", "utf8")).DATABASE_URL ?? "";
  // The reset erases everything, so never touch a database not meant for tests.
  if (!new URL(url).pathname.endsWith("_test")) {
    throw new Error("Refusing to reset: the database name in .env.test must end in _test.");
  }
  execFileSync("pnpm", ["exec", "prisma", "migrate", "reset", "--force"], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: ["ignore", "ignore", "inherit"],
  });
}
