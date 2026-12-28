import { beforeEach, describe, expect, test, vi } from "vitest";
import { loginAction, logoutAction } from "@/actions/auth";

const { signIn, signOut, redirect, revalidatePath, get, set } = vi.hoisted(() => ({
  signIn: vi.fn(),
  signOut: vi.fn(),
  redirect: vi.fn(),
  revalidatePath: vi.fn(),
  get: vi.fn(),
  set: vi.fn(),
}));
const requestHeaders = new Headers({ "x-forwarded-for": "203.0.113.7" });
vi.mock("next/headers", () => ({
  headers: async () => requestHeaders,
  cookies: async () => ({ get, set }),
}));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/server/services/auth", () => ({ signIn, signOut }));
vi.mock("@/server/session", () => ({}));

function form(fields: Record<string, string>) {
  const formData = new FormData();
  for (const [name, value] of Object.entries(fields)) formData.set(name, value);
  return formData;
}
const login = (changes: Record<string, string> = {}) =>
  loginAction(
    null,
    form({ email: "Mona@Example.com ", password: " p ", locale: "en", returnTo: "/en/x", ...changes }),
  );

beforeEach(() => {
  vi.clearAllMocks();
  signIn.mockResolvedValue({ ok: true, data: { locale: "ar" } });
  get.mockReturnValue({ value: "en" });
});

// Both actions are public by design, so there is no session or role to test.
describe("loginAction", () => {
  test("uses the password exactly as typed, and returns to the page", async () => {
    await login();
    expect(signIn).toHaveBeenCalledExactlyOnceWith(
      { email: "mona@example.com", password: " p " },
      "203.0.113.7",
    );
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(redirect).toHaveBeenCalledExactlyOnceWith("/en/x");
  });

  test("ignores a return address outside the site", async () => {
    await login({ returnTo: "https://evil.example" });
    expect(redirect).toHaveBeenCalledExactlyOnceWith("/en");
  });

  test("requires both fields", async () => {
    expect(await login({ email: " ", password: "" })).toEqual({
      ok: false,
      error: "validation",
      fieldErrors: { email: ["validation.required"], password: ["validation.required"] },
      values: { email: " " },
    });
    expect(signIn).not.toHaveBeenCalled();
  });

  test("a failure keeps the email but never the password", async () => {
    signIn.mockResolvedValue({ ok: false, error: "auth.invalidCredentials" });
    expect(await login({ password: "secret" })).toEqual({
      ok: false,
      error: "auth.invalidCredentials",
      values: { email: "Mona@Example.com " },
    });
  });

  // FR-037
  test("a language the browser remembers stays, whatever the account's is", async () => {
    expect(await login({ scripted: "1" })).toEqual({ ok: true, data: { location: "/en/x" } });
    expect(set).not.toHaveBeenCalled();
  });

  test.each([undefined, { value: "fr" }])(
    "with no remembered language (%j), uses and remembers the account's",
    async (cookie) => {
      get.mockReturnValue(cookie);
      expect(await login({ scripted: "1" })).toEqual({ ok: true, data: { location: "/ar/x" } });
      expect(set).toHaveBeenCalledExactlyOnceWith(
        "NEXT_LOCALE",
        "ar",
        expect.objectContaining({ maxAge: 31_536_000, httpOnly: true }),
      );
    },
  );
});

test("logoutAction ends the session and opens the home page", async () => {
  await logoutAction(form({ locale: "en" }));
  expect(signOut).toHaveBeenCalledExactlyOnceWith(requestHeaders);
  expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  expect(redirect).toHaveBeenCalledExactlyOnceWith("/en");
});

test("logoutAction still works with a changed language field", async () => {
  await logoutAction(form({ locale: "//evil.example" }));
  expect(signOut).toHaveBeenCalledOnce();
  expect(redirect).toHaveBeenCalledExactlyOnceWith("/ar");
});
