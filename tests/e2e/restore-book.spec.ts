import { expect } from "@playwright/test";
import {
  addBook,
  BOOK_PAGE,
  checkScreen,
  copyCodes,
  field,
  heading,
  locales,
  logInAsLibrarian,
  submitButton,
  test,
} from "./helpers";

for (const { locale, m } of locales) {
  test(`${locale}: adding a retired book's ISBN offers to restore it (P007-AC8)`, async ({
    page,
  }) => {
    await logInAsLibrarian(page, m, `/${locale}/manage/books/new`);
    const { isbn } = await addBook(page, locale, m, { title: "Kept title", copies: "3" });
    const bookUrl = page.url();
    const old = await copyCodes(page).allTextContents();
    await page.getByRole("main").getByText(m.ManageBooks.retireBook, { exact: true }).last().locator("..").click();
    await submitButton(page, m.ManageBooks.confirm).filter({ visible: true }).click();
    await expect(page.getByText(m.ManageBooks.retiredNotice)).toBeVisible();

    await page.goto(`/${locale}/manage/books/new`);
    await field(page, m.BookFields.title).fill("Typed title");
    await field(page, m.BookFields.authors).fill("Someone");
    await field(page, m.BookFields.isbn).fill(isbn);
    await submitButton(page, m.ManageBooks.save).click();
    await expect(field(page, m.BookFields.isbn)).toHaveAccessibleDescription(
      new RegExp(m.books.isbnRetired),
    );
    await expect(page.getByRole("main").getByRole("alert")).toContainText("Kept title");
    await checkScreen(page);

    await submitButton(page, m.ManageBooks.restore).click();
    await expect(page).toHaveURL(BOOK_PAGE);
    expect(page.url()).toBe(bookUrl);
    await expect(heading(page)).toHaveText("Kept title");
    await expect(page.getByText(m.ManageBooks.retiredNotice)).toHaveCount(0);

    await field(page, m.ManageBooks.addCopiesCount).fill("2");
    await submitButton(page, m.ManageBooks.addCopies).click();
    await expect(copyCodes(page)).toHaveCount(5);
    const all = await copyCodes(page).allTextContents();
    expect(all.slice(0, 3)).toEqual(old);
    const main = page.getByRole("main");
    await expect(main.getByText(m.ManageBooks.status.RETIRED, { exact: true })).toHaveCount(3);
    await expect(main.getByText(m.ManageBooks.status.AVAILABLE, { exact: true })).toHaveCount(2);
  });
}
