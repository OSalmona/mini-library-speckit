import { expect } from "@playwright/test";
import { linkIn, waitForEmail } from "../setup/inbox";
import { locales, logIn, logoutButton, registerIn, switcher, test } from "./helpers";

const [ar, en] = locales;

test("the language follows the account", async ({ page, browser, baseURL }) => {
  // Registered in English: the first email is English.
  const { email, password } = await registerIn(page, "en", en.m);
  expect((await waitForEmail(email)).Subject).toBe(en.m.Emails.verifyEmail.subject);

  // Switching changes the account, so the next email is Arabic.
  await switcher(page, en.m).click();
  await expect(page).toHaveURL("/ar");
  await page.getByRole("button", { name: ar.m.VerificationNotice.resend }).click();
  await expect(page.getByText(ar.m.VerificationNotice.sent)).toBeVisible();
  const second = await waitForEmail(email, 2);
  expect(second.Subject).toBe(ar.m.Emails.verifyEmail.subject);
  expect(linkIn(second).pathname).toBe("/ar/verify-email");

  // A browser that remembers nothing takes the account's language.
  const fresh = await browser.newContext({ baseURL });
  const freshPage = await fresh.newPage();
  await freshPage.goto("/en/login");
  await logIn(freshPage, en.m, email, password);
  await expect(freshPage).toHaveURL("/ar");
  await expect(freshPage.locator("html")).toHaveAttribute("lang", "ar");
  await expect(freshPage.locator("html")).toHaveAttribute("dir", "rtl");
  await freshPage.goto("/");
  await expect(freshPage).toHaveURL("/ar");
  await fresh.close();

  // A browser that remembers English keeps it, and so does the account.
  const remembering = await browser.newContext({ baseURL });
  await remembering.addCookies([{ name: "NEXT_LOCALE", value: "en", url: baseURL! }]);
  const rememberingPage = await remembering.newPage();
  await rememberingPage.goto("/en/login");
  await logIn(rememberingPage, en.m, email, password);
  await expect(logoutButton(rememberingPage, en.m)).toBeVisible();
  await expect(rememberingPage).toHaveURL("/en");
  await rememberingPage.getByRole("button", { name: en.m.VerificationNotice.resend }).click();
  await expect(rememberingPage.getByText(en.m.VerificationNotice.sent)).toBeVisible();
  expect((await waitForEmail(email, 3)).Subject).toBe(ar.m.Emails.verifyEmail.subject);
  await remembering.close();
});
