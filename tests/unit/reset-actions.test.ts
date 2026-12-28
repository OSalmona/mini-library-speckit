import { beforeEach, expect, test, vi } from "vitest";
import { requestPasswordResetAction, resetPasswordAction } from "@/actions/auth";

const { requestPasswordReset, resetPassword } = vi.hoisted(() => ({
  requestPasswordReset: vi.fn(),
  resetPassword: vi.fn(),
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7" }),
  cookies: async () => ({}),
}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/services/auth", () => ({ requestPasswordReset, resetPassword }));
vi.mock("@/server/session", () => ({}));

function form(fields: Record<string, string>) {
  const formData = new FormData();
  for (const [name, value] of Object.entries(fields)) formData.set(name, value);
  return formData;
}
beforeEach(() => vi.resetAllMocks());

// Both actions are public by design, so there is no session or role to test.
test("asks for a link", async () => {
  requestPasswordReset.mockResolvedValue({ ok: true });
  expect(await requestPasswordResetAction(null, form({ email: " Mona@Example.com" }))).toEqual({
    ok: true,
  });
  expect(requestPasswordReset).toHaveBeenCalledExactlyOnceWith(
    { email: "mona@example.com" },
    "203.0.113.7",
  );
});

test("an invalid email is kept and never reaches the service", async () => {
  expect(await requestPasswordResetAction(null, form({ email: "mona" }))).toEqual({
    ok: false,
    error: "validation",
    fieldErrors: { email: ["validation.email.invalid"] },
    values: { email: "mona" },
  });
  expect(requestPasswordReset).not.toHaveBeenCalled();
});

test("sets a new password", async () => {
  resetPassword.mockResolvedValue({ ok: true });
  const fields = { token: "abc", password: "n3w-password", confirmPassword: "n3w-password" };
  expect(await resetPasswordAction(null, form(fields))).toEqual({ ok: true });
  expect(resetPassword).toHaveBeenCalledExactlyOnceWith(
    { token: "abc", password: "n3w-password" },
    "203.0.113.7",
  );
});

test("an invalid password doesn't use up the link", async () => {
  const fields = { token: "abc", password: "weak", confirmPassword: "other" };
  expect(await resetPasswordAction(null, form(fields))).toEqual({
    ok: false,
    error: "validation",
    fieldErrors: {
      password: ["validation.password.weak"],
      confirmPassword: ["validation.password.mismatch"],
    },
  });
  expect(resetPassword).not.toHaveBeenCalled();
});

test("a missing token is an invalid link", async () => {
  const fields = { password: "n3w-password", confirmPassword: "n3w-password" };
  expect(await resetPasswordAction(null, form(fields))).toEqual({
    ok: false,
    error: "auth.linkInvalid",
  });
});
