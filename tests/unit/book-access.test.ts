import { beforeEach, expect, test, vi } from "vitest";
import * as actions from "@/actions/books";
import * as repositories from "@/server/repositories/books";
import * as copyRepositories from "@/server/repositories/copies";
import { runInTransaction } from "@/server/repositories/transaction";
import * as services from "@/server/services/books";
import { getCurrentUser } from "@/server/session";
import { BOOK_ID, bookFields, form } from "../setup/book-actions";
import { member } from "../setup/books";

// Goes through every export, so a new action or service function is covered too.

const { getSessionUser } = vi.hoisted(() => ({ getSessionUser: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect ${to}`);
  },
  notFound: () => {
    throw new Error("not found");
  },
}));
vi.mock("@/server/services/auth", () => ({ getSessionUser }));
vi.mock("@/server/db", () => ({ db: {} }));
vi.mock("@/server/repositories/books");
vi.mock("@/server/repositories/copies");
vi.mock("@/server/repositories/transaction", () => ({ runInTransaction: vi.fn() }));

beforeEach(() => void vi.clearAllMocks());

const untouched = () => {
  for (const layer of [repositories, copyRepositories]) {
    for (const fn of Object.values(layer)) {
      if (vi.isMockFunction(fn)) expect(fn).not.toHaveBeenCalled();
    }
  }
  expect(runInTransaction).not.toHaveBeenCalled();
};
const input = () => form({ ...bookFields, bookId: BOOK_ID, copyId: BOOK_ID, copies: "1" });

test.each(Object.entries(actions))("%s refuses visitors and members (P007-AC7)", async (_, action) => {
  getSessionUser.mockResolvedValue(null);
  await expect(action(null, input())).rejects.toThrow(
    /^redirect \/en\/login\?returnTo=%2Fen%2Fmanage%2Fbooks/,
  );
  getSessionUser.mockResolvedValue(member);
  await expect(action(null, input())).rejects.toThrow("not found");
  untouched();
});

test.each(Object.entries(services))("the service's %s refuses a member", async (_, service) => {
  const call = service as (...args: unknown[]) => Promise<unknown>;
  await expect(call(member, BOOK_ID, {})).rejects.toThrow(/librarian/);
  untouched();
});

test("there is something to check", () => {
  expect(Object.keys(actions)).toHaveLength(6);
  expect(Object.keys(services)).toHaveLength(9);
  expect(getCurrentUser).toBeTypeOf("function");
});
