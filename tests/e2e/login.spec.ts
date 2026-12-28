import { expect } from "@playwright/test";
import {
  checkScreen,
  field,
  locales,
  logIn,
  loginLink,
  logoutButton,
  registerIn,
  submitButton,
  test,
} from "./helpers";

for (const { locale, m } of locales) {
  test(`${locale}: logs out from any page, and back in to the page that needed it`, async ({
    page,
  }) => {
    const { email, password } = await registerIn(page, locale, m);
    await page.goto(`/${locale}/e2e-member`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(email);
    await logoutButton(page, m).click();
    await expect(page).toHaveURL(`/${locale}`);
    await expect(loginLink(page, m)).toBeVisible();

    await page.goto(`/${locale}/e2e-member`);
    await expect(page).toHaveURL(new RegExp(`/${locale}/login\\?returnTo=`));
    await checkScreen(page);

    await logIn(page, m, email, "wr0ng-password");
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(m.auth.invalidCredentials);
    await expect(field(page, m.Fields.email)).toHaveValue(email);

    await logIn(page, m, email, password);
    await expect(page).toHaveURL(`/${locale}/e2e-member?page=2`);

    await page.goto(`/${locale}/login`);
    await expect(page).toHaveURL(`/${locale}`);
    await checkScreen(page); // with the notice and the account menu
  });
}

const [, { m }] = locales;

test("the header's login link comes back to the current page", async ({ page }) => {
  await page.goto("/en/no-such-page?x=1");
  await expect(loginLink(page, m)).toHaveAttribute(
    "href",
    "/en/login?returnTo=%2Fen%2Fno-such-page%3Fx%3D1",
  );
  await page.goto("/en/login");
  await expect(loginLink(page, m)).toHaveAttribute("href", "/en/login");
});

test("ignores a return address outside the site", async ({ page }) => {
  const { email, password } = await registerIn(page, "en", m);
  await logoutButton(page, m).click();
  await expect(loginLink(page, m)).toBeVisible();
  await page.goto("/en/login?returnTo=https://example.com");
  await logIn(page, m, email, password);
  await expect(page).toHaveURL("/en");
});

test("a member doesn't see a librarian's page", async ({ page }) => {
  await registerIn(page, "en", m);
  await page.goto("/en/e2e-librarian");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(m.NotFound.title);
  await expect(page.getByText("librarian-page")).toHaveCount(0);
});

test("a page visit renews the session, and loading links ahead doesn't", async ({ page }) => {
  await registerIn(page, "en", m);
  const response = await page.request.get("/en");
  const renewed = response
    .headersArray()
    .filter(({ name, value }) => name.toLowerCase() === "set-cookie" && /session_token/.test(value));
  expect(renewed).toHaveLength(1);
  expect(renewed[0]!.value).toMatch(/Max-Age=1800/);
  expect(renewed[0]!.value).toMatch(/HttpOnly/i);

  const prefetch = await page.request.get("/en", { headers: { "next-router-prefetch": "1" } });
  expect(prefetch.headers()["set-cookie"] ?? "").not.toContain("session_token");
});

test("a session that has ended is a visit like any other", async ({ page, context }) => {
  const { email, password } = await registerIn(page, "en", m);
  // Another tab logs out, so this browser still holds the old cookie.
  const cookies = await context.cookies();
  await logoutButton(page, m).click();
  await expect(loginLink(page, m)).toBeVisible();
  await context.addCookies(cookies);

  await page.goto("/en/login");
  await logIn(page, m, email, password);
  await expect(page).toHaveURL("/en");
  await expect(logoutButton(page, m)).toBeVisible();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("shows a failure and logs in", async ({ page }) => {
    await page.goto("/en/register");
    await page.goto("/en/login");
    await logIn(page, m, "nobody@example.com", "x");
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(m.auth.invalidCredentials);
    await expect(submitButton(page, m.Login.submit)).toBeEnabled();
  });
});
