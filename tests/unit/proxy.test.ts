import { NextRequest } from "next/server";
import { beforeEach, expect, test, vi } from "vitest";
import { proxy } from "@/proxy";

const { refreshSession } = vi.hoisted(() => ({ refreshSession: vi.fn() }));
vi.mock("@/server/services/auth", () => ({ refreshSession }));

const SESSION = "better-auth.session_token=abc";
const visit = (path: string, cookie = "", method = "GET") =>
  proxy(new NextRequest(`http://localhost${path}`, { method, headers: { cookie } }));

beforeEach(() => {
  refreshSession.mockReset().mockResolvedValue(["a=1; Path=/", "b=2; Path=/"]);
});

test.each([SESSION, `__Secure-${SESSION}`])("a page visit with %s renews it", async (cookie) => {
  const response = await visit("/en", cookie);
  expect(refreshSession).toHaveBeenCalledOnce();
  expect(refreshSession.mock.calls[0]![0].get("cookie")).toBe(cookie);
  expect(response.headers.getSetCookie()).toEqual(["a=1; Path=/", "b=2; Path=/"]);
});

test.each([
  ["a visitor", "/en", "NEXT_LOCALE=en", "GET"],
  ["an action", "/en", SESSION, "POST"],
])("%s doesn't renew anything", async (_name, path, cookie, method) => {
  const response = await visit(path, cookie, method);
  expect(refreshSession).not.toHaveBeenCalled();
  expect(response.headers.getSetCookie()).toEqual([]);
});

test("the page still loads if renewing fails, and nothing private is logged", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  refreshSession.mockRejectedValue(new Error("private-detail"));
  const response = await visit("/en", SESSION);
  expect(response.status).toBe(200);
  expect(JSON.stringify(log.mock.calls)).not.toContain("private-detail");
});

test.each([
  ["/", "", "/ar"],
  ["/books?q=x", "NEXT_LOCALE=en", "/en/books?q=x"],
  ["/", "NEXT_LOCALE=fr", "/ar"],
])("%s with cookie %j goes to %s", async (path, cookie, target) => {
  const response = await visit(path, cookie);
  expect(response.status).toBe(307);
  expect(response.headers.get("location")).toBe(`http://localhost${target}`);
});
