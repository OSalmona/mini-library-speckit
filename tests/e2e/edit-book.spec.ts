import { expect } from "@playwright/test";
import { newIsbn } from "../setup/books";
import {
  addBook,
  checkScreen,
  field,
  heading,
  locales,
  logInAsLibrarian,
  submitButton,
  test,
} from "./helpers";

for (const { locale, m } of locales) {
  test(`${locale}: finds a book by part of its title and corrects it`, async ({ page }) => {
    await logInAsLibrarian(page, m, `/${locale}/manage/books/new`);
    const tag = newIsbn();
    const { isbn } = await addBook(page, locale, m, { title: `مكتبة ${tag}`, copies: "2" });
    const other = await addBook(page, locale, m);

    await page.goto(`/${locale}/manage/books`);
    await field(page, m.ManageBooks.searchLabel).fill(`مكتبه ${tag}`);
    await submitButton(page, m.ManageBooks.search).click();
    const rows = page.getByRole("main").getByRole("listitem").filter({ hasText: isbn });
    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText("Test Author");
    await expect(rows).toContainText(locale === "ar" ? "٢" : "2");
    await expect(field(page, m.ManageBooks.searchLabel)).toHaveValue(`مكتبه ${tag}`);
    await checkScreen(page);

    await rows.getByRole("link").click();
    await expect(heading(page)).toHaveText(`مكتبة ${tag}`);
    await page.getByRole("link", { name: m.ManageBooks.edit, exact: true }).click();
    await expect(field(page, m.BookFields.isbn)).toHaveValue(isbn);
    await checkScreen(page);

    await field(page, m.BookFields.title).fill(`Corrected ${tag}`);
    await field(page, m.BookFields.isbn).fill(other.isbn);
    await submitButton(page, m.ManageBooks.save).click();
    await expect(field(page, m.BookFields.isbn)).toHaveAccessibleDescription(
      new RegExp(m.books.isbnExists),
    );
    await field(page, m.BookFields.isbn).fill(isbn);
    await submitButton(page, m.ManageBooks.save).click();
    await expect(heading(page)).toHaveText(`Corrected ${tag}`);

    await page.goto(`/${locale}/manage/books?q=${tag}`);
    await expect(page.getByRole("link", { name: `Corrected ${tag}` })).toBeVisible();
    await page.goto(`/${locale}/manage/books?q=nothing-${tag}`);
    await expect(page.getByRole("main").getByText(m.ManageBooks.noMatch)).toBeVisible();
  });
}

const [, { m }] = locales;

test("an address without a book shows the not-found page, and bad queries are ignored", async ({
  page,
}) => {
  await logInAsLibrarian(page, m, "/en/manage/books?page=99999");
  await expect(heading(page)).toHaveText(m.ManageBooks.title);
  await page.goto("/en/manage/books?page=x&retired=2&q=a&q=b");
  await expect(heading(page)).toHaveText(m.ManageBooks.title);
  for (const id of ["nope", "3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d"]) {
    for (const path of [id, `${id}/edit`]) {
      await page.goto(`/en/manage/books/${path}`);
      await expect(heading(page)).toHaveText(m.NotFound.title);
    }
  }
});
