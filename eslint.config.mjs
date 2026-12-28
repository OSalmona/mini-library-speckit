import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// --- Layer boundaries (T310-R1, R2, R12; Engineering/architecture.md §4) ---

/** Matches a folder or file under src/ by alias (@/…) or by relative path. */
const inSrc = (path) => `^(@/|(\\.\\.?/)+(src/)?)${path}(/|$)`;

const ui = {
  regex: inSrc("(app|components)"),
  message: "Lower layers must not import pages or components (T310-R1).",
};
const actions = {
  regex: inSrc("actions"),
  message: "Only pages and components may import Server Actions (T310-R1).",
};
const services = {
  regex: inSrc("(server/)?services"),
  message: "This layer must not import services (T310-R1).",
};
const repositories = {
  regex: inSrc("(server/)?repositories"),
  message: "Only services may import repositories (T310-R1).",
};
const schemas = {
  regex: inSrc("lib/schemas"),
  message: "Repositories receive validated values, not schemas (T310-R3).",
};
const db = {
  regex: inSrc("(server/)?db"),
  message: "Only repositories may use the database client (T310-R2).",
};
const prisma = {
  regex: `^@prisma/|${inSrc("generated/prisma")}`,
  allowTypeImports: true,
  message: "Only repositories may use Prisma Client; types are fine (T310-R2).",
};
const nodemailer = {
  regex: "^nodemailer(/|$)",
  message: "Only src/server/email/send.ts may import Nodemailer (T600-R1).",
};
const email = {
  regex: inSrc("(server/)?email"),
  message: "Send email from a service (T600).",
};
const nextRequest = {
  regex: "^next/(navigation|cache|headers|server)$",
  message: "Services and repositories must not use Next.js request APIs (T310-R1).",
};

const betterAuth = {
  // The address helper has no access to accounts, so anyone may use it.
  regex: `^(better-auth|@better-auth)(/(?!core/utils/ip$)|$)|${inSrc("server/auth")}|^\\.\\./auth$`,
  message: "Only src/server/services/auth.ts may use Better Auth (T500-R2, T510-R2).",
};

// A later block replaces an earlier one, so each lists everything it forbids.
const layerWithAuth = (files, patterns, ignores = []) => ({
  files,
  ignores,
  rules: { "@typescript-eslint/no-restricted-imports": ["error", { patterns }] },
});
const layer = (files, patterns, ignores) =>
  layerWithAuth(files, [...patterns, betterAuth], ignores);

const layers = [
  layer(["src/**/*.{ts,tsx}"], [actions, services, repositories, db, prisma, nodemailer, email]),
  layer(["src/{app,components}/**/*.{ts,tsx}"], [repositories, db, prisma, nodemailer, email]),
  layer(["src/actions/**/*.ts"], [ui, repositories, db, prisma, nodemailer, email]),
  // Entry points that read or extend the session (T500-R8, T520-R1).
  layer(
    ["src/proxy.ts", "src/server/session.ts"],
    [ui, actions, repositories, db, prisma, nodemailer, email],
  ),
  layer(["src/server/services/**/*.ts"], [ui, actions, db, prisma, nodemailer, nextRequest]),
  layerWithAuth(
    ["src/server/services/auth.ts"],
    [ui, actions, db, prisma, nodemailer, nextRequest],
  ),
  layer(
    ["src/server/repositories/**/*.ts"],
    [ui, actions, services, schemas, nodemailer, email, nextRequest],
  ),
  layer(["src/server/db.ts"], [ui, actions, services, repositories, nodemailer, email, nextRequest]),
  layerWithAuth(
    ["src/server/auth.ts"],
    [ui, actions, services, repositories, nodemailer, email, nextRequest],
  ),
  layer(["src/server/email/**/*.ts"], [ui, actions, services, repositories, db, prisma]),
  layer(
    ["src/server/email/**/*.ts"],
    [ui, actions, services, repositories, db, prisma, nodemailer],
    ["src/server/email/send.ts"],
  ),
  layer(["scripts/**/*.ts"], [ui, actions, repositories, db, prisma, nodemailer, email]),
];

// --- Logical utilities only, so right-to-left works (T110-R1) ---

const physical =
  "(^|[\\s:!])-?(" +
  "(m[lr]|p[lr]|scroll-[mp][lr]|left|right)-(\\d|\\[|\\(|auto|px|full)" +
  "|((text|float|clear)-(left|right)|border-[lr]|rounded-([lr]|[tb][lr]))(-|\\s|$)" +
  ")";
const physicalUtilities = ["Literal[value=", "TemplateElement[value.raw="].map((start) => ({
  selector: `${start}/${physical}/]`,
  message: "Use logical utilities such as ms-*, pe-*, start-* or text-start (T110-R1).",
}));

const serverOnly = {
  selector: 'Program:not(:has(> ImportDeclaration[source.value="server-only"]))',
  message: 'Files in src/server must import "server-only" (T300-R11).',
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...layers,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: { "no-restricted-syntax": ["error", ...physicalUtilities] },
  },
  {
    files: ["src/server/**/*.ts"],
    rules: { "no-restricted-syntax": ["error", ...physicalUtilities, serverOnly] },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "src/generated/**",
  ]),
]);

export default eslintConfig;
