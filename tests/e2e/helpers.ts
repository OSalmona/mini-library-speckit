import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";
import ar from "../../messages/ar.json" with { type: "json" };
import en from "../../messages/en.json" with { type: "json" };
import { e2eLibrarian, newIdentity, newIp } from "../setup/accounts";
import { newIsbn } from "../setup/books";

export const locales = [
  { locale: "ar", dir: "rtl", other: "en", m: ar },
  { locale: "en", dir: "ltr", other: "ar", m: en },
] as const;

type Messages = (typeof locales)[number]["m"];

/** Gives each test its own address, so tests don't use up each other's limits. */
export const test = base.extend({
  // Playwright requires the first parameter to be a destructured object.
  extraHTTPHeaders: async ({}, provide) => {
    await provide({ "x-forwarded-for": newIp() });
  },
});

/** A form field. Next.js keeps the previous page in the document, hidden. */
export const field = (page: Page, label: string) =>
  page.getByLabel(label, { exact: true }).filter({ visible: true });

export async function fillRegistration(page: Page, m: Messages, details = newIdentity()) {
  await field(page, m.Fields.name).fill(details.name);
  await field(page, m.Fields.email).fill(details.email);
  await field(page, m.Fields.phone).fill(details.phone);
  await field(page, m.Fields.nationalId).fill(details.nationalId);
  await field(page, m.Fields.password).fill(details.password);
  await field(page, m.Fields.confirmPassword).fill(details.password);
  return details;
}

/** Registers in this browser, which leaves it logged in on the home page. */
export async function registerIn(page: Page, locale: "ar" | "en", m: Messages) {
  await page.goto(`/${locale}/register`);
  const details = await fillRegistration(page, m);
  await submitButton(page, m.Register.submit).click();
  await expect(page).toHaveURL(`/${locale}`);
  await expect(logoutButton(page, m)).toBeVisible();
  return details;
}

export async function logIn(page: Page, m: Messages, email: string, password: string) {
  await field(page, m.Fields.email).fill(email);
  await field(page, m.Fields.password).fill(password);
  await submitButton(page, m.Login.submit).click();
}

/** Logs in as the librarian, coming back to `path`. */
export async function logInAsLibrarian(page: Page, m: Messages, path: string) {
  const [, locale] = path.split("/");
  await page.goto(`/${locale}/login?returnTo=${encodeURIComponent(path)}`);
  // Otherwise the account's language would replace the page's (specs/002 FR-037).
  await page
    .context()
    .addCookies([{ name: "NEXT_LOCALE", value: locale!, url: new URL(page.url()).origin }]);
  await logIn(page, m, e2eLibrarian.email, e2eLibrarian.password);
  await expect(page).toHaveURL(path, { timeout: 15_000 }); // hashing is slow on a busy computer
  await expect(logoutButton(page, m)).toBeVisible();
}

/** Adds a book through the form, and stays on its page. */
export async function addBook(
  page: Page,
  locale: "ar" | "en",
  m: Messages,
  { title = "Test book", isbn = newIsbn(), copies = "1", authors = "Test Author" } = {},
) {
  await page.goto(`/${locale}/manage/books/new`);
  await field(page, m.BookFields.title).fill(title);
  await field(page, m.BookFields.authors).fill(authors);
  await field(page, m.BookFields.isbn).fill(isbn);
  await field(page, m.BookFields.copies).fill(copies);
  await submitButton(page, m.ManageBooks.save).click();
  await expect(page).toHaveURL(BOOK_PAGE, { timeout: 15_000 });
  await expect(heading(page)).toHaveText(title);
  return { title, isbn };
}

export const BOOK_PAGE = /\/manage\/books\/[0-9a-f-]{36}$/;

export const heading = (page: Page) =>
  page.getByRole("heading", { level: 1 }).filter({ visible: true });

/** The IDs of the copies on a book's page. */
export const copyCodes = (page: Page) => page.getByRole("main").getByText(/^C-\d{6,}$/);

export const submitButton = (page: Page, name: string) =>
  page.getByRole("main").getByRole("button", { name, exact: true });

export const logoutButton = (page: Page, m: Messages) =>
  page.getByRole("banner").getByRole("button", { name: m.Account.logOut });

export const loginLink = (page: Page, m: Messages) =>
  page.getByRole("banner").getByRole("link", { name: m.Account.logIn });

/** Checks WCAG 2.2 AA and sideways scrolling at 360 px and at desktop width. */
export async function checkScreen(page: Page) {
  for (const viewport of [
    { width: 360, height: 740 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(viewport);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `sideways scroll at ${viewport.width}px`).toBeLessThanOrEqual(0);

    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations).toEqual([]);
  }
}

export const switcher = (page: Page, m: (typeof locales)[number]["m"]) =>
  page.getByRole("button", { name: m.LanguageSwitcher.switchTo });
