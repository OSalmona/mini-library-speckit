import { expect } from "@playwright/test";
import { newIsbn } from "../setup/books";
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

const arabicDigits = (text: string) =>
  text.replace(/\d/g, (digit) => String.fromCharCode(0x660 + Number(digit)));

for (const { locale, m } of locales) {
  test(`${locale}: adds a book with 3 copies after fixing its errors`, async ({ page }) => {
    await logInAsLibrarian(page, m, `/${locale}/manage/books/new`);
    const isbn = newIsbn();
    const category = `Category ${isbn}`;
    await field(page, m.BookFields.title).fill("ألف ليلة and One");
    await field(page, m.BookFields.isbn).fill("9780306406158");
    await field(page, m.BookFields.newCategories).fill(category);
    await field(page, m.BookFields.copies).fill("101");
    await submitButton(page, m.ManageBooks.save).click();

    // Each error is with its field, and the rest is kept (FR-010).
    await expect(field(page, m.BookFields.authors)).toHaveAccessibleDescription(
      new RegExp(m.validation.required),
    );
    await expect(field(page, m.BookFields.authors)).toBeFocused();
    await expect(field(page, m.BookFields.isbn)).toHaveAccessibleDescription(
      new RegExp(m.validation.isbn.invalid),
    );
    await expect(field(page, m.BookFields.copies)).toHaveAccessibleDescription(
      new RegExp(m.validation.copies.first),
    );
    await expect(field(page, m.BookFields.title)).toHaveValue("ألف ليلة and One");
    await expect(field(page, m.BookFields.newCategories)).toHaveValue(category);
    await checkScreen(page);

    await field(page, m.BookFields.authors).fill("Mona Ali\nأحمد علي");
    await field(page, m.BookFields.isbn).fill(arabicDigits(isbn));
    await field(page, m.BookFields.publicationYear).fill(arabicDigits("1990"));
    await field(page, m.BookFields.copies).fill(arabicDigits("3"));
    await submitButton(page, m.ManageBooks.save).click();

    await expect(page).toHaveURL(BOOK_PAGE);
    await expect(heading(page)).toHaveText("ألف ليلة and One");
    const main = page.getByRole("main");
    for (const text of ["Mona Ali", "أحمد علي", isbn, category]) {
      await expect(main.getByText(text, { exact: true })).toBeVisible();
    }
    await expect(main.getByText(locale === "ar" ? "١٩٩٠" : "1990")).toBeVisible();
    expect(new Set(await copyCodes(page).allTextContents()).size).toBe(3);
    await checkScreen(page);

    // The next form starts empty, with the new category to choose.
    await page.goto(`/${locale}/manage/books/new`);
    await expect(field(page, m.BookFields.title)).toHaveValue("");
    await page.getByRole("checkbox", { name: category }).check();
    await field(page, m.BookFields.title).fill("Again");
    await field(page, m.BookFields.authors).fill("Someone");
    await field(page, m.BookFields.isbn).fill(isbn);
    await submitButton(page, m.ManageBooks.save).click();
    await expect(field(page, m.BookFields.isbn)).toHaveAccessibleDescription(
      new RegExp(m.books.isbnExists),
    );
    await expect(page.getByRole("checkbox", { name: category })).toBeChecked();
  });
}

const [, { m }] = locales;

test("a double click adds one book", async ({ page }) => {
  await logInAsLibrarian(page, m, "/en/manage/books/new");
  const isbn = newIsbn();
  await field(page, m.BookFields.title).fill("Once");
  await field(page, m.BookFields.authors).fill("Someone");
  await field(page, m.BookFields.isbn).fill(isbn);
  await submitButton(page, m.ManageBooks.save).dblclick();
  await expect(page).toHaveURL(BOOK_PAGE);
  await page.goto(`/en/manage/books?q=${isbn}`);
  await expect(page.getByRole("main").getByRole("link", { name: "Once" })).toHaveCount(1);
});

test("a cover that can't be loaded leaves the placeholder", async ({ page }) => {
  let asked = 0;
  await page.route("https://covers.example.com/**", (route) => {
    asked++;
    expect(route.request().headers().referer).toBeUndefined();
    return route.abort();
  });
  await logInAsLibrarian(page, m, "/en/manage/books/new");
  await field(page, m.BookFields.coverUrl).fill("http://covers.example.com/a.jpg");
  await field(page, m.BookFields.title).fill("Broken cover");
  await field(page, m.BookFields.authors).fill("Someone");
  await field(page, m.BookFields.isbn).fill(newIsbn());
  await submitButton(page, m.ManageBooks.save).click();
  await expect(field(page, m.BookFields.coverUrl)).toHaveAccessibleDescription(
    new RegExp(m.validation.coverUrl.invalid),
  );
  await field(page, m.BookFields.coverUrl).fill("https://covers.example.com/a.jpg");
  await submitButton(page, m.ManageBooks.save).click();
  await expect(heading(page)).toHaveText("Broken cover");
  await expect(page.getByTestId("cover-placeholder")).toBeVisible();
  await expect.poll(() => asked).toBeGreaterThan(0);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("adds and edits a book", async ({ page }) => {
    await logInAsLibrarian(page, m, "/en/manage/books/new");
    await field(page, m.BookFields.title).fill("No script");
    await submitButton(page, m.ManageBooks.save).click();
    await expect(field(page, m.BookFields.isbn)).toHaveAccessibleDescription(
      new RegExp(m.validation.required),
    );
    await expect(field(page, m.BookFields.title)).toHaveValue("No script");

    await addBook(page, "en", m, { title: "No script", copies: "2" });
    await expect(copyCodes(page)).toHaveCount(2);
    await page.getByRole("link", { name: m.ManageBooks.edit, exact: true }).click();
    await field(page, m.BookFields.title).fill("Edited");
    await submitButton(page, m.ManageBooks.save).click();
    await expect(heading(page)).toHaveText("Edited");
  });
});
