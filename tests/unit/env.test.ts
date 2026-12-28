import { expect, test } from "vitest";
import { parseEnv } from "@/server/env-schema";

const valid = {
  NODE_ENV: "development",
  DATABASE_URL: "postgresql://user:hunter2@localhost:5432/app",
  SMTP_HOST: "localhost",
  SMTP_PORT: "1025",
  SMTP_USER: "",
  SMTP_PASS: "",
  SMTP_FROM: "Mini Library <no-reply@localhost>",
  BETTER_AUTH_SECRET: "a-test-secret-of-at-least-32-characters",
  BETTER_AUTH_URL: "http://localhost:3000",
};

test("returns typed settings", () => {
  expect(parseEnv(valid)).toMatchObject({ SMTP_PORT: 1025, SMTP_USER: undefined });
});

test("names every bad setting without printing values", () => {
  const parse = () =>
    parseEnv({
      ...valid,
      DATABASE_URL: "mysql://user:hunter2@localhost/app",
      SMTP_HOST: undefined,
      SMTP_PORT: "99999",
      SMTP_PASS: "topsecret",
    });
  expect(parse).toThrow(/DATABASE_URL is malformed/);
  expect(parse).toThrow(/SMTP_HOST is missing/);
  expect(parse).toThrow(/SMTP_PORT is malformed/);
  expect(parse).toThrow(/SMTP_USER is missing/);
  expect(parse).not.toThrow(/hunter2|99999|topsecret/);
});

test.each([
  "DATABASE_URL",
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_FROM",
  "BETTER_AUTH_SECRET",
  "BETTER_AUTH_URL",
])("requires %s", (name) => {
  expect(() => parseEnv({ ...valid, [name]: undefined })).toThrow(`${name} is missing`);
  expect(() => parseEnv({ ...valid, [name]: "" })).toThrow(`${name} is missing`);
});

test("allows a remote email server only in production", () => {
  const remote = { ...valid, SMTP_HOST: "smtp.example.com" };
  expect(() => parseEnv(remote)).toThrow(/SMTP_HOST must be local/);
  expect(() => parseEnv({ ...remote, NODE_ENV: "test" })).toThrow(/SMTP_HOST must be local/);
  expect(parseEnv({ ...remote, NODE_ENV: "production" }).SMTP_HOST).toBe("smtp.example.com");
});

test("requires a long secret and doesn't print it", () => {
  const parse = () => parseEnv({ ...valid, BETTER_AUTH_SECRET: "short-secret" });
  expect(parse).toThrow(/BETTER_AUTH_SECRET is malformed/);
  expect(parse).not.toThrow(/short-secret/);
});

test.each([
  "http://library.example",
  "https://library.example/app",
  "https://library.example?x=1",
  "ftp://localhost",
  "library.example",
])("rejects %s as the site address", (url) => {
  expect(() => parseEnv({ ...valid, BETTER_AUTH_URL: url })).toThrow(
    /BETTER_AUTH_URL is malformed/,
  );
});

test.each([
  ["https://library.example/", "https://library.example"],
  ["http://127.0.0.1:3000", "http://127.0.0.1:3000"],
])("accepts %s as the site address", (url, origin) => {
  expect(parseEnv({ ...valid, BETTER_AUTH_URL: url }).BETTER_AUTH_URL).toBe(origin);
});
