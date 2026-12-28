import { afterAll, describe, expect, test } from "vitest";
import { db } from "@/server/db";
import { createAccount } from "../setup/accounts";
import { createBookRow, createLoan, newIsbn } from "../setup/books";

afterAll(() => db.$disconnect());

test("an ISBN and a category name are unique (BR-08)", async () => {
  const { isbn } = await createBookRow();
  await expect(createBookRow({ isbn })).rejects.toMatchObject({ code: "P2002" });
  const name = `Category ${newIsbn()}`;
  await db.category.create({ data: { name } });
  await expect(db.category.create({ data: { name: name.toUpperCase() } })).rejects.toMatchObject({
    code: "P2002",
  });
});

test.each([
  ["book_isbn_format", { isbn: "0306406152" }],
  ["book_isbn_format", { isbn: "٩٧٨٠٣٠٦٤٠٦١٥٧" }],
  ["book_title_not_empty", { title: "" }],
  ["book_has_author", { authors: [] }],
  ["book_publication_year_range", { publicationYear: 999 }],
  ["book_cover_url_https", { coverUrl: "http://example.com/a.jpg" }],
])("%s rejects %j", async (constraint, changes) => {
  await expect(createBookRow(changes)).rejects.toThrow(constraint);
});

test("a book's authors can't be missing, and a category needs a name", async () => {
  const { id } = await createBookRow();
  await expect(
    db.$executeRaw`UPDATE book SET authors = NULL WHERE id = ${id}::uuid`,
  ).rejects.toThrow("book_has_author");
  await expect(db.category.create({ data: { name: "" } })).rejects.toThrow("category_name_not_empty");
});

describe("copy IDs", () => {
  test("come from the database, are unique, and keep their format", async () => {
    const { id, copies } = await createBookRow({}, 3);
    expect(new Set(copies.map(({ code }) => code)).size).toBe(3);
    for (const { code } of copies) expect(code).toMatch(/^C-\d{6,}$/);
    await expect(
      db.copy.create({ data: { bookId: id, code: copies[0]!.code } }),
    ).rejects.toMatchObject({ code: "P2002" });
    await expect(db.copy.create({ data: { bookId: id, code: "123" } })).rejects.toThrow(
      "copy_code_format",
    );
  });

  test("aren't cut above C-999999", async () => {
    await db.$queryRaw`SELECT setval('copy_code_seq', 1234566)`;
    const { copies } = await createBookRow({}, 2);
    expect(copies.map(({ code }) => code).sort()).toEqual(["C-1234567", "C-1234568"]);
  });
});

describe("loans", () => {
  test("a copy is on one active loan at most, however many have ended (T200-R3)", async () => {
    const { copies } = await createBookRow({}, 1);
    const copyId = copies[0]!.id;
    await createLoan(copyId, { returned: true });
    await createLoan(copyId, { returned: true });
    await createLoan(copyId);
    await expect(createLoan(copyId)).rejects.toMatchObject({ code: "P2002" });
  });

  test("the status, return date and librarian agree", async () => {
    const { copies } = await createBookRow({}, 1);
    const { id: memberId } = await createAccount();
    const base = { memberId, copyId: copies[0]!.id, dueDate: new Date("2027-01-01") };
    await expect(db.loan.create({ data: { ...base, status: "RETURNED" } })).rejects.toThrow(
      "loan_returned_has_date",
    );
    await expect(
      db.loan.create({ data: { ...base, returnedAt: new Date(), returnedById: memberId } }),
    ).rejects.toThrow("loan_returned_has_date");
    await expect(
      db.loan.create({ data: { ...base, status: "RETURNED", returnedAt: new Date() } }),
    ).rejects.toThrow("loan_return_has_librarian");
  });
});

test("nothing with history can be deleted (T200-R7)", async () => {
  const { id, copies } = await createBookRow({}, 1);
  const loan = await createLoan(copies[0]!.id);
  const category = await db.category.create({ data: { name: `Category ${newIsbn()}` } });
  await db.bookCategory.create({ data: { bookId: id, categoryId: category.id } });
  for (const attempt of [
    db.book.delete({ where: { id } }),
    db.category.delete({ where: { id: category.id } }),
    db.copy.delete({ where: { id: copies[0]!.id } }),
    db.user.delete({ where: { id: loan.memberId } }),
  ]) {
    await expect(attempt).rejects.toMatchObject({ code: "P2003" });
  }
});
