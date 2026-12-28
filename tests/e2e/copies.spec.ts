import { expect } from "@playwright/test";
import {
  addBook,
  copyCodes,
  field,
  locales,
  logInAsLibrarian,
  submitButton,
  test,
} from "./helpers";

for (const { locale, m } of locales) {
  test(`${locale}: adds 2 copies to a book with 3`, async ({ page }) => {
    await logInAsLibrarian(page, m, `/${locale}/manage/books/new`);
    await addBook(page, locale, m, { copies: "3" });
    const before = await copyCodes(page).allTextContents();
    const count = field(page, m.ManageBooks.addCopiesCount);
    const add = submitButton(page, m.ManageBooks.addCopies);

    await count.fill("0");
    await add.click();
    await expect(count).toHaveAccessibleDescription(m.validation.copies.more);
    await expect(count).toHaveValue("0");

    await count.fill(locale === "ar" ? "٢" : "2");
    await add.click();
    await expect(page.getByRole("main").getByRole("status")).toContainText(
      locale === "ar" ? "٢" : "2",
    );
    await expect(copyCodes(page)).toHaveCount(5);
    const after = await copyCodes(page).allTextContents();
    expect(after.slice(0, 3)).toEqual(before);
    expect(new Set(after).size).toBe(5);
  });
}
