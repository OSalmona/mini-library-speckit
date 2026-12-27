import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { defineConfig } from "vitest/config";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // The real module throws outside React Server Components.
      "server-only": path("./tests/setup/server-only.ts"),
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["tests/{unit,lint}/**/*.test.{ts,tsx}"],
        },
      },
      {
        extends: true,
        test: {
          name: "db",
          include: ["tests/db/**/*.test.ts"],
          env: parseEnv(readFileSync(path("./.env.test"), "utf8")) as Record<string, string>,
          globalSetup: ["./tests/setup/db.ts"],
          // The files share one database.
          fileParallelism: false,
        },
      },
    ],
  },
});
