import { beforeEach, expect, test, vi } from "vitest";
import { setLocaleAction } from "@/actions/locale";

const { set, redirect, getCurrentUser, saveLocale } = vi.hoisted(() => ({
  set: vi.fn(),
  redirect: vi.fn(),
  getCurrentUser: vi.fn(),
  saveLocale: vi.fn(),
}));
vi.mock("@/server/session", () => ({ getCurrentUser }));
vi.mock("@/server/services/users", () => ({ saveLocale }));
vi.mock("next/headers", () => ({ cookies: async () => ({ set }) }));
vi.mock("next/navigation", () => ({ redirect }));

function submit(fields: Record<string, string>) {
  const formData = new FormData();
  for (const [name, value] of Object.entries(fields)) formData.set(name, value);
  return setLocaleAction(null, formData);
}

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue(null);
});

// This action is public by design: visitors may choose a language too.
test("remembers the language for a year and returns to the same page", async () => {
  await submit({ locale: "en", returnTo: "/ar/books?q=x" });
  expect(set).toHaveBeenCalledExactlyOnceWith("NEXT_LOCALE", "en", {
    maxAge: 31_536_000,
    path: "/",
    sameSite: "lax",
    httpOnly: true,
  });
  expect(redirect).toHaveBeenCalledExactlyOnceWith("/en/books?q=x");
});

test("lets the browser load the page when scripts run", async () => {
  expect(await submit({ locale: "en", returnTo: "/ar?x=1", scripted: "1" })).toEqual({
    ok: true,
    data: { location: "/en?x=1" },
  });
  expect(set).toHaveBeenCalledOnce();
  expect(redirect).not.toHaveBeenCalled();
});

test("goes to the home page when the return path isn't on this site", async () => {
  await submit({ locale: "en", returnTo: "//evil.example" });
  expect(redirect).toHaveBeenCalledExactlyOnceWith("/en");
});

test("changes nothing for an unknown language", async () => {
  expect(await submit({ locale: "fr", returnTo: "/ar" })).toEqual({
    ok: false,
    error: "validation",
    fieldErrors: { locale: ["validation.locale.invalid"] },
  });
  expect(set).not.toHaveBeenCalled();
  expect(redirect).not.toHaveBeenCalled();
});

test("saves the language on the account of a logged-in user", async () => {
  getCurrentUser.mockResolvedValue({ id: "user-1" });
  await submit({ locale: "en", returnTo: "/ar" });
  expect(getCurrentUser).toHaveBeenCalledWith({ extend: true });
  expect(saveLocale).toHaveBeenCalledExactlyOnceWith("user-1", "en");
});

test("saves nothing for a visitor", async () => {
  await submit({ locale: "en", returnTo: "/ar" });
  expect(saveLocale).not.toHaveBeenCalled();
});
