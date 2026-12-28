import { beforeEach, expect, test, vi } from "vitest";
import { resendVerificationAction, verifyEmailAction } from "@/actions/auth";

const { verifyEmail, resendVerification, requireMember, revalidatePath } = vi.hoisted(() => ({
  verifyEmail: vi.fn(),
  resendVerification: vi.fn(),
  requireMember: vi.fn(),
  revalidatePath: vi.fn(),
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7" }),
  cookies: async () => ({}),
}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/server/services/auth", () => ({ verifyEmail, resendVerification }));
vi.mock("@/server/session", () => ({ requireMember }));

function form(fields: Record<string, string>) {
  const formData = new FormData();
  for (const [name, value] of Object.entries(fields)) formData.set(name, value);
  return formData;
}
beforeEach(() => vi.resetAllMocks());

// Public by design: the token is the permission.
test("verifies, and updates the notice", async () => {
  verifyEmail.mockResolvedValue({ ok: true });
  expect(await verifyEmailAction(null, form({ token: "abc" }))).toEqual({ ok: true });
  expect(verifyEmail).toHaveBeenCalledExactlyOnceWith("abc");
  expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
});

test.each<Record<string, string>>([{}, { token: "" }, { token: "x".repeat(3000) }])(
  "a missing or malformed token never reaches the service",
  async (fields) => {
    expect(await verifyEmailAction(null, form(fields))).toEqual({
      ok: false,
      error: "auth.linkInvalid",
    });
    expect(verifyEmail).not.toHaveBeenCalled();
  },
);

const resend = () => resendVerificationAction(null, form({ locale: "en", returnTo: "/en/x" }));

test("resend is for the logged-in user", async () => {
  const user = { id: "1" };
  requireMember.mockResolvedValue(user);
  resendVerification.mockResolvedValue({ ok: true });
  expect(await resend()).toEqual({ ok: true });
  expect(requireMember).toHaveBeenCalledWith({ locale: "en", returnTo: "/en/x", extend: true });
  expect(resendVerification).toHaveBeenCalledExactlyOnceWith(user, "203.0.113.7");
});

test("a visitor who resends is sent to login", async () => {
  requireMember.mockRejectedValue(new Error("redirect"));
  await expect(resend()).rejects.toThrow("redirect");
  expect(resendVerification).not.toHaveBeenCalled();
});
