import { expect } from "@playwright/test";
import {
  addBook,
  field,
  heading,
  locales,
  logIn,
  logInAsLibrarian,
  logoutButton,
  registerIn,
  test,
} from "./helpers";

for (const { locale, m } of locales) {
  test(`${locale}: only librarians open catalogue management (P007-AC7)`, async ({
    page,
    browser,
  }) => {
    const manage = (target: typeof page) =>
      target.getByRole("banner").getByRole("link", { name: m.Account.manageBooks });

    await logInAsLibrarian(page, m, `/${locale}`);
    await manage(page).click();
    await expect(heading(page)).toHaveText(m.ManageBooks.title);
    const { title } = await addBook(page, locale, m, { title: `Secret ${Date.now()}` });
    const bookPath = new URL(page.url()).pathname;
    const paths = [
      `/${locale}/manage/books?q=Secret`,
      `/${locale}/manage/books/new`,
      bookPath,
      `${bookPath}/edit`,
    ];

    const context = await browser.newContext({
      baseURL: new URL(page.url()).origin,
      extraHTTPHeaders: { "x-forwarded-for": `198.51.100.${Math.ceil(Math.random() * 250)}` },
    });
    const other = await context.newPage();
    for (const path of paths) {
      await other.goto(path);
      await expect(other).toHaveURL(`/${locale}/login?returnTo=${encodeURIComponent(path)}`);
    }
    await expect(manage(other)).toHaveCount(0);

    const { email, password } = await registerIn(other, locale, m);
    await expect(manage(other)).toHaveCount(0);
    for (const path of paths) {
      const html = await (await other.request.get(path)).text();
      expect(html).not.toContain(title);
      expect(html).not.toContain('name="isbn"');
      await other.goto(path);
      await expect(heading(other)).toHaveText(m.NotFound.title);
    }

    // A member who logs in from a management address still gets the not-found page.
    await logoutButton(other, m).click();
    await expect(logoutButton(other, m)).toHaveCount(0);
    await other.goto(bookPath);
    await expect(field(other, m.Fields.email)).toBeVisible();
    await logIn(other, m, email, password);
    await expect(heading(other)).toHaveText(m.NotFound.title);
    await context.close();
  });
}
