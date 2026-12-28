import { afterEach, expect, test, vi } from "vitest";
import { logSecurityEvent, type SecurityEvent } from "@/server/security-log";

afterEach(() => {
  vi.restoreAllMocks();
});

test.each<SecurityEvent>([
  { event: "account-locked", accountId: "user-1" },
  { event: "limit-reached", flow: "login" },
  { event: "password-reset", accountId: "user-1" },
  { event: "email-failed", accountId: "user-1", code: "ESOCKET" },
])("writes $event as one JSON line with the time", (event) => {
  const log = vi.spyOn(console, "info").mockImplementation(() => {});
  logSecurityEvent(event);

  expect(log).toHaveBeenCalledOnce();
  const line = String(log.mock.calls[0]?.[0]);
  expect(line).not.toContain("\n");
  const { time, ...rest } = JSON.parse(line);
  expect(rest).toEqual(event);
  expect(new Date(time).toISOString()).toBe(time);
});
