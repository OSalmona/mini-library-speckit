import { beforeEach, expect, test, vi } from "vitest";
import { requireLibrarian, requireMember } from "@/server/session";

const { getSessionUser } = vi.hoisted(() => ({ getSessionUser: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect ${url}`);
  },
  notFound: () => {
    throw new Error("not found");
  },
}));
vi.mock("@/server/services/auth", () => ({ getSessionUser }));

const access = { locale: "en", returnTo: "/en/loans?page=2" } as const;
const member = { id: "1", role: "MEMBER" };
const librarian = { id: "2", role: "LIBRARIAN" };
beforeEach(() => void getSessionUser.mockReset());

test.each([requireMember, requireLibrarian])("a visitor goes to login and back", async (check) => {
  getSessionUser.mockResolvedValue(null);
  await expect(check(access)).rejects.toThrow(
    "redirect /en/login?returnTo=%2Fen%2Floans%3Fpage%3D2",
  );
});

test("a member passes only the member check", async () => {
  getSessionUser.mockResolvedValue(member);
  await expect(requireMember(access)).resolves.toBe(member);
  await expect(requireLibrarian(access)).rejects.toThrow("not found");
});

test("a librarian passes both checks", async () => {
  getSessionUser.mockResolvedValue(librarian);
  await expect(requireMember(access)).resolves.toBe(librarian);
  await expect(requireLibrarian(access)).resolves.toBe(librarian);
});

test("extends the session only when asked", async () => {
  getSessionUser.mockResolvedValue(member);
  await requireMember(access);
  expect(getSessionUser).toHaveBeenLastCalledWith(expect.anything(), { extend: false });
  await requireMember({ ...access, extend: true });
  expect(getSessionUser).toHaveBeenLastCalledWith(expect.anything(), { extend: true });
});
