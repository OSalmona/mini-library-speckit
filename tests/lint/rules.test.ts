import { ESLint } from "eslint";
import { beforeAll, describe, expect, test } from "vitest";

const eslint = new ESLint();
const RULES = ["@typescript-eslint/no-restricted-imports", "no-restricted-syntax"];

/** Lints code as if it were saved at `filePath`. Nothing is written to disk. */
async function violations(filePath: string, code: string) {
  const [result] = await eslint.lintText(code, { filePath });
  expect(result?.messages.filter((message) => message.fatal)).toEqual([]);
  return result!.messages.filter((message) => RULES.includes(message.ruleId ?? "")).length;
}

// Loading the configuration takes most of the time on a busy computer.
beforeAll(() => eslint.lintText("", { filePath: "src/lib/utils.ts" }), 60_000);

const importing = (path: string) => `import "server-only";\nimport { x } from "${path}";\nx();\n`;

describe("layer boundaries reject", () => {
  test.each([
    ["src/app/[locale]/page.tsx", "@/server/repositories/loans"],
    ["src/app/[locale]/page.tsx", "../../server/repositories/loans"],
    ["src/app/[locale]/page.tsx", "@/server/db"],
    ["src/app/[locale]/page.tsx", "@prisma/client"],
    ["src/components/card.tsx", "@/server/repositories/loans"],
    ["src/components/card.tsx", "../server/db"],
    ["src/components/card.tsx", "@/generated/prisma/client"],
    ["src/actions/loans.ts", "@/server/repositories/loans"],
    ["src/actions/loans.ts", "../server/db"],
    ["src/actions/loans.ts", "@/generated/prisma/client"],
    ["src/actions/loans.ts", "@/components/card"],
    ["src/server/services/loans.ts", "@/actions/loans"],
    ["src/server/services/loans.ts", "../../actions/loans"],
    ["src/server/services/loans.ts", "@/server/db"],
    ["src/server/services/loans.ts", "../db"],
    ["src/server/services/loans.ts", "@/generated/prisma/client"],
    ["src/server/services/loans.ts", "next/headers"],
    ["src/server/services/loans.ts", "next/cache"],
    ["src/server/services/loans.ts", "next/navigation"],
    ["src/server/repositories/loans.ts", "@/server/services/loans"],
    ["src/server/repositories/loans.ts", "../services/loans"],
    ["src/server/repositories/loans.ts", "@/actions/loans"],
    ["src/server/repositories/loans.ts", "@/lib/schemas/loans"],
    ["src/server/repositories/loans.ts", "next/cache"],
    ["src/lib/dates.ts", "@/server/services/loans"],
    ["src/lib/schemas/loans.ts", "@/server/repositories/loans"],
    ["scripts/send-reminders.ts", "../src/server/repositories/loans"],
    ["scripts/send-reminders.ts", "@/server/db"],
    ["scripts/send-reminders.ts", "@/actions/loans"],
    ["src/server/services/loans.ts", "nodemailer"],
    ["src/server/email/templates/due-soon.ts", "nodemailer"],
    ["src/actions/loans.ts", "nodemailer"],
    ["src/proxy.ts", "@/server/repositories/users"],
    ["src/proxy.ts", "@/server/auth"],
    ["src/server/session.ts", "@/server/db"],
    ["src/server/session.ts", "@/server/auth"],
    ["src/actions/auth.ts", "@/server/auth"],
    ["src/actions/auth.ts", "better-auth"],
    ["src/app/[locale]/page.tsx", "better-auth/react"],
    ["src/server/services/users.ts", "../auth"],
    ["src/server/services/users.ts", "@better-auth/core/context"],
    ["src/server/auth.ts", "@/server/services/auth"],
    ["src/server/auth.ts", "@/server/email/send"],
  ])("%s importing %s", async (file, path) => {
    expect(await violations(file, importing(path))).toBe(1);
  });
});

describe("layer boundaries allow", () => {
  test.each([
    ["src/app/[locale]/page.tsx", "@/server/services/books"],
    ["src/app/[locale]/page.tsx", "@/actions/loans"],
    ["src/app/[locale]/page.tsx", "@/lib/schemas/books"],
    ["src/actions/loans.ts", "@/server/services/loans"],
    ["src/actions/loans.ts", "next/cache"],
    ["src/server/services/loans.ts", "@/server/repositories/loans"],
    ["src/server/services/loans.ts", "@/server/services/books"],
    ["src/server/services/loans.ts", "@/server/email/send"],
    ["src/server/repositories/loans.ts", "@/server/db"],
    ["src/server/repositories/loans.ts", "@/generated/prisma/client"],
    ["src/server/email/send.ts", "nodemailer"],
    ["scripts/send-reminders.ts", "../src/server/services/reminders"],
    ["src/proxy.ts", "@/server/services/auth"],
    ["src/server/session.ts", "@/server/services/auth"],
    ["src/server/session.ts", "next/headers"],
    ["src/server/services/auth.ts", "@/server/auth"],
    ["src/server/auth.ts", "better-auth"],
    ["src/server/auth.ts", "@/server/db"],
    ["src/actions/auth.ts", "@/server/services/auth"],
    ["src/actions/auth.ts", "@/lib/schemas/auth"],
    ["src/lib/client-ip.ts", "@better-auth/core/utils/ip"],
  ])("%s importing %s", async (file, path) => {
    expect(await violations(file, importing(path))).toBe(0);
  });

  test("Prisma types in a service", async () => {
    const code =
      'import "server-only";\nimport type { Loan } from "@/generated/prisma/client";\nexport type X = Loan;\n';
    expect(await violations("src/server/services/loans.ts", code)).toBe(0);
  });
});

describe("physical utilities", () => {
  const element = (classes: string) => `export const A = () => <p className="${classes}" />;\n`;

  test.each([
    "ml-2",
    "flex mr-auto",
    "sm:-ml-2",
    "!pl-4",
    "hover:pr-[3px]",
    "left-0",
    "md:right-1/2",
    "text-left",
    "sm:text-right",
    "border-l",
    "border-r-2",
    "rounded-tl-md",
    "float-right",
  ])("rejects %s", async (classes) => {
    expect(await violations("src/components/a.tsx", element(classes))).toBe(1);
  });

  test("rejects them inside template strings", async () => {
    const code = "export const a = (b: string) => `ml-2 ${b}`;\n";
    expect(await violations("src/components/a.tsx", code)).toBe(1);
  });

  test("allows logical utilities and ordinary words", async () => {
    const classes = "ms-2 pe-4 start-0 -end-2 text-start border-s rounded-ss-md left-to-right";
    expect(await violations("src/components/a.tsx", element(classes))).toBe(0);
  });
});

test("files in src/server must import server-only", async () => {
  expect(await violations("src/server/services/loans.ts", "export const a = 1;\n")).toBe(1);
  expect(await violations("src/lib/dates.ts", "export const a = 1;\n")).toBe(0);
});
