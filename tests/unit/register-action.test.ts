import { beforeEach, expect, test, vi } from "vitest";
import { registerAction } from "@/actions/auth";

const { register, redirect, revalidatePath } = vi.hoisted(() => ({
  register: vi.fn(),
  redirect: vi.fn(),
  revalidatePath: vi.fn(),
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7" }),
  cookies: async () => ({}),
}));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/server/services/auth", () => ({ register }));
vi.mock("@/server/session", () => ({}));

const valid = {
  name: " Mona Ali ",
  email: "Mona@Example.com",
  phone: "٠١٠١٢٣٤٥٦٧٨",
  nationalId: "٢٩٠٠١٠١١٢٣٤٥٦٧",
  password: "passw0rd",
  confirmPassword: "passw0rd",
  locale: "en",
  returnTo: "/en/books?q=x",
};
function submit(changes: Record<string, string> = {}) {
  const formData = new FormData();
  for (const [name, value] of Object.entries({ ...valid, ...changes })) formData.set(name, value);
  return registerAction(null, formData);
}

beforeEach(() => {
  vi.clearAllMocks();
  register.mockResolvedValue({ ok: true });
});

// This action is public by design, so there is no session or role to test.
test("passes clean values and the address to the service, then returns the user", async () => {
  await submit({ role: "LIBRARIAN" });
  expect(register).toHaveBeenCalledExactlyOnceWith(
    {
      name: "Mona Ali",
      email: "mona@example.com",
      phone: "01012345678",
      nationalId: "29001011234567",
      password: "passw0rd",
      locale: "en",
    },
    "203.0.113.7",
  );
  expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  expect(redirect).toHaveBeenCalledExactlyOnceWith("/en/books?q=x");
});

test("lets the browser load the page when scripts run", async () => {
  expect(await submit({ scripted: "1", returnTo: "//evil.example" })).toEqual({
    ok: true,
    data: { location: "/en" },
  });
  expect(redirect).not.toHaveBeenCalled();
});

test("invalid input never reaches the service, and passwords aren't returned", async () => {
  const result = await submit({ phone: "123", password: "secret-1", confirmPassword: "secret-2" });
  expect(result).toEqual({
    ok: false,
    error: "validation",
    fieldErrors: {
      phone: ["validation.phone.invalid"],
      confirmPassword: ["validation.password.mismatch"],
    },
    values: {
      name: " Mona Ali ",
      email: "Mona@Example.com",
      phone: "123",
      nationalId: valid.nationalId,
    },
  });
  expect(register).not.toHaveBeenCalled();
});

test("returns the service's errors with what was typed", async () => {
  const failure = {
    ok: false,
    error: "validation",
    fieldErrors: { email: ["auth.emailExists"] },
  };
  register.mockResolvedValue(failure);
  const result = await submit();
  expect(result).toMatchObject({ ...failure, values: { phone: valid.phone } });
  expect(JSON.stringify(result)).not.toContain(valid.password);
  expect(redirect).not.toHaveBeenCalled();
});
