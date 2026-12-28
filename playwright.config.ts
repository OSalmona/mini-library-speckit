import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  // The longest tests scan several screens for accessibility, at two widths each.
  timeout: 60_000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"] },
    { name: "firefox", use: devices["Desktop Firefox"] },
    { name: "webkit", use: devices["Desktop Safari"] },
  ],
  // A production build that also contains the page.e2e.tsx pages.
  webServer: {
    command: `pnpm exec prisma migrate deploy && pnpm exec tsx --conditions=react-server tests/setup/e2e-librarian.ts && pnpm build && pnpm start --port ${PORT}`,
    url: `http://localhost:${PORT}/ar`,
    timeout: 300_000,
    env: {
      ...(parseEnv(readFileSync(".env.test", "utf8")) as Record<string, string>),
      E2E: "1",
    },
  },
});
