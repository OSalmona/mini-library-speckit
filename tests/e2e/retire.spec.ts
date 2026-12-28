import { expect, type Page } from "@playwright/test";
import { e2eLoanedBook } from "../setup/accounts";
import { addBook, checkScreen, copyCodes, heading, locales, logInAsLibrarian, submitButton, test } from "./helpers";

type Messages = (typeof locales)[number]["m"];

/** Opens the question, then confirms. Nothing is sent by the first press. */
async function confirm(page: Page, m: Messages, label: string) {
  await page.getByRole("main").getByText(label, { exact: true }).locator("..").click();
  await submitButton(page, m.ManageBooks.confirm).filter({ visible: true }).click();
}
const copyRow = (page: Page, code: string) =>
  page.getByRole("main").getByRole("listitem").filter({ hasText: code });

for (const { locale, m } of locales) {
  test(`${locale}: retires a copy, then the book`, async ({ page }) => {
    await logInAsLibrarian(page, m, `/${locale}/manage/books/new`);
    const { title, isbn } = await addBook(page, locale, m, { copies: "2" });
    const [first, second] = await copyCodes(page).allTextContents();
    const status = page.getByRole("main").getByRole("status");

    await confirm(page, m, m.ManageBooks.retireCopy.replace("{code}", first!));
    await expect(status).toContainText(first!);
    await expect(status).toBeFocused();
    await expect(copyRow(page, first!).filter({ hasText: m.ManageBooks.status.RETIRED })).toHaveCount(1);
    await expect(copyRow(page, second!)).toContainText(m.ManageBooks.status.AVAILABLE);

    await page.getByRole("main").getByText(m.ManageBooks.retireBook, { exact: true }).last().locator("..").click();
    await expect(page.getByText(m.ManageBooks.retireBookWarning)).toBeVisible();
    await checkScreen(page);
    await submitButton(page, m.ManageBooks.confirm).filter({ visible: true }).click();
    await expect(page.getByText(m.ManageBooks.retiredNotice)).toBeVisible();
    await expect(submitButton(page, m.ManageBooks.addCopies)).toHaveCount(0);
    await checkScreen(page);

    await page.goto(`/${locale}/manage/books?q=${isbn}`);
    await expect(page.getByText(m.ManageBooks.noMatch)).toBeVisible();
    await page.getByRole("checkbox", { name: m.ManageBooks.showRetired }).check();
    await submitButton(page, m.ManageBooks.search).click();
    const row = page.getByRole("main").getByRole("listitem").filter({ hasText: isbn });
    await expect(row).toContainText(title);
    await expect(row).toContainText(m.ManageBooks.retired);
  });

  test(`${locale}: refuses a copy on loan and its book (P007-AC6)`, async ({ page }) => {
    await logInAsLibrarian(page, m, `/${locale}/manage/books?q=${e2eLoanedBook.isbn}`);
    await page.getByRole("link", { name: e2eLoanedBook.title }).click();
    await expect(heading(page)).toHaveText(e2eLoanedBook.title);
    const code = (await copyCodes(page).first().textContent())!;
    const alert = page.getByRole("main").getByRole("alert");

    await confirm(page, m, m.ManageBooks.retireCopy.replace("{code}", code));
    await expect(alert).toContainText(m.books.copyOnLoan);
    await expect(alert).toContainText(code);
    await page.reload();
    await confirm(page, m, m.ManageBooks.retireBook);
    await expect(alert).toHaveText(m.books.hasLoans);
    await page.reload();
    await expect(copyRow(page, code)).toContainText(m.ManageBooks.status.ON_LOAN);
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("retires a copy and the book, and restores it", async ({ page }) => {
    const [, { m }] = locales;
    await logInAsLibrarian(page, m, "/en/manage/books/new");
    await addBook(page, "en", m, { copies: "2" });
    const [first] = await copyCodes(page).allTextContents();
    await confirm(page, m, m.ManageBooks.retireCopy.replace("{code}", first!));
    await expect(copyRow(page, first!)).toContainText(m.ManageBooks.status.RETIRED);
    await confirm(page, m, m.ManageBooks.retireBook);
    await expect(page.getByText(m.ManageBooks.retiredNotice)).toBeVisible();
    await submitButton(page, m.ManageBooks.restore).click();
    await expect(page.getByText(m.ManageBooks.retiredNotice)).toHaveCount(0);
  });
});
