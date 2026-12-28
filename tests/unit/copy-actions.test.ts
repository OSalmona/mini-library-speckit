import { beforeEach, describe, expect, test, vi } from "vitest";
import { addCopiesAction, retireBookAction, retireCopyAction } from "@/actions/books";
import { addCopies, retireBook, retireCopy } from "@/server/services/books";
import { BOOK_ID, form, requireLibrarian, revalidatePath } from "../setup/book-actions";
import { librarian } from "../setup/books";

vi.mock("next/navigation", () => import("../setup/book-actions"));
vi.mock("next/cache", () => import("../setup/book-actions"));
vi.mock("@/server/session", () => import("../setup/book-actions"));
vi.mock("@/server/services/books", () => ({
  addCopies: vi.fn(),
  retireBook: vi.fn(),
  retireCopy: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(addCopies).mockResolvedValue({ ok: true, data: { codes: ["C-000001", "C-000002"] } });
  vi.mocked(retireCopy).mockResolvedValue({ ok: true, data: { code: "C-000001" } });
  vi.mocked(retireBook).mockResolvedValue({ ok: true, data: { bookId: BOOK_ID } });
});

describe("addCopiesAction", () => {
  const add = (copies: string) => addCopiesAction(null, form({ bookId: BOOK_ID, copies }));

  test("says how many were added", async () => {
    expect(await add("٢")).toEqual({ ok: true, data: { count: 2 } });
    expect(addCopies).toHaveBeenCalledExactlyOnceWith(librarian, BOOK_ID, 2);
    expect(revalidatePath).toHaveBeenCalled();
  });

  test.each(["0", "101", "-1", "1.5", "", "x"])("rejects %j", async (copies) => {
    expect(await add(copies)).toEqual({
      ok: false,
      error: "validation",
      fieldErrors: { copies: ["validation.copies.more"] },
      values: { copies },
    });
    expect(addCopies).not.toHaveBeenCalled();
  });
});

describe("retiring", () => {
  test("a copy returns its ID", async () => {
    expect(await retireCopyAction(null, form({ copyId: BOOK_ID }))).toEqual({
      ok: true,
      data: { code: "C-000001" },
    });
    expect(retireCopy).toHaveBeenCalledExactlyOnceWith(librarian, BOOK_ID);
    expect(revalidatePath).toHaveBeenCalled();
  });

  test("a refused copy says which one", async () => {
    vi.mocked(retireCopy).mockResolvedValue({ ok: false, error: "books.copyOnLoan" });
    expect(await retireCopyAction(null, form({ copyId: BOOK_ID }))).toEqual({
      ok: false,
      error: "books.copyOnLoan",
      values: { copyId: BOOK_ID },
    });
  });

  test("a book, and its refusal", async () => {
    expect((await retireBookAction(null, form({ bookId: BOOK_ID }))).ok).toBe(true);
    expect(revalidatePath).toHaveBeenCalled();
    vi.mocked(retireBook).mockResolvedValue({ ok: false, error: "books.hasLoans" });
    expect(await retireBookAction(null, form({ bookId: BOOK_ID }))).toEqual({
      ok: false,
      error: "books.hasLoans",
    });
  });
});

test("each checks for a librarian first, and refuses a malformed ID", async () => {
  for (const [action, service] of [
    [addCopiesAction, addCopies],
    [retireCopyAction, retireCopy],
    [retireBookAction, retireBook],
  ] as const) {
    requireLibrarian.mockRejectedValueOnce(new Error("NEXT_NOT_FOUND"));
    const ids = { bookId: BOOK_ID, copyId: BOOK_ID, copies: "1" };
    await expect(action(null, form(ids))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(await action(null, form({ bookId: "x", copyId: "x", copies: "1" }))).toMatchObject({
      ok: false,
      error: "books.notFound",
    });
    expect(service).not.toHaveBeenCalled();
  }
});
