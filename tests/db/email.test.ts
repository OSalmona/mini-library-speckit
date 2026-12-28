import { randomUUID } from "node:crypto";
import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  vi.restoreAllMocks();
});

const message = (subject: string) => ({
  to: "reader@example.com",
  subject,
  html: "<p>private-content</p>",
  text: "private-content",
});

test("delivers to the local inbox", async () => {
  const { sendEmail } = await import("@/server/email/send");
  const subject = `مرحبًا ${randomUUID()}`;
  expect(await sendEmail(message(subject))).toEqual({ ok: true });

  const query = encodeURIComponent(`subject:"${subject}"`);
  const response = await fetch(`http://localhost:8025/api/v1/search?query=${query}`);
  const { messages } = await response.json();
  expect(messages).toHaveLength(1);
  expect(messages[0].To[0].Address).toBe("reader@example.com");
});

test("reports a failure without throwing or logging private data", async () => {
  vi.stubEnv("SMTP_PORT", "1"); // nothing listens here
  vi.stubEnv("SMTP_USER", "smtp-user");
  vi.stubEnv("SMTP_PASS", "smtp-pass");
  const log = vi.spyOn(console, "info").mockImplementation(() => {});

  const { sendEmail } = await import("@/server/email/send");
  expect(await sendEmail({ ...message("private-subject"), accountId: "user-1" })).toEqual({
    ok: false,
  });
  expect(log).toHaveBeenCalledOnce();
  expect(JSON.parse(log.mock.calls[0]![0])).toMatchObject({
    event: "email-failed",
    accountId: "user-1",
    code: "ESOCKET",
  });
  expect(JSON.stringify(log.mock.calls)).not.toMatch(/reader@|private-|smtp-/);
});
