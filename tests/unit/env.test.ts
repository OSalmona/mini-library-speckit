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

test.each(["DATABASE_URL", "SMTP_HOST", "SMTP_PORT", "SMTP_FROM"])("requires %s", (name) => {
  expect(() => parseEnv({ ...valid, [name]: undefined })).toThrow(`${name} is missing`);
  expect(() => parseEnv({ ...valid, [name]: "" })).toThrow(`${name} is missing`);
});

test("allows a remote email server only in production", () => {
  const remote = { ...valid, SMTP_HOST: "smtp.example.com" };
  expect(() => parseEnv(remote)).toThrow(/SMTP_HOST must be local/);
  expect(() => parseEnv({ ...remote, NODE_ENV: "test" })).toThrow(/SMTP_HOST must be local/);
  expect(parseEnv({ ...remote, NODE_ENV: "production" }).SMTP_HOST).toBe("smtp.example.com");
});
