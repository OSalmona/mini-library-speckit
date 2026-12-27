import { expect, test } from "@playwright/test";
import { locales, switcher } from "./helpers";

const [ar, en] = locales;

test("keeps the path and query", async ({ page }) => {
  await page.goto("/ar?x=1");
  await switcher(page, ar.m).click();
  await expect(page).toHaveURL("/en?x=1");
  // Regression: switching without a full page load dropped these attributes.
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.m.Home.title);
});

test("is remembered in a new browser session, and can be switched back", async ({
  page,
  browser,
  baseURL,
}) => {
  await page.goto("/");
  await switcher(page, ar.m).click();
  await expect(page).toHaveURL("/en");

  // Keep only cookies that survive closing the browser.
  const { cookies } = await page.context().storageState();
  const later = await browser.newContext({
    baseURL,
    storageState: { cookies: cookies.filter((cookie) => cookie.expires > 0), origins: [] },
  });
  const laterPage = await later.newPage();
  await laterPage.goto("/");
  await expect(laterPage).toHaveURL("/en");

  await switcher(laterPage, en.m).click();
  await expect(laterPage).toHaveURL("/ar");
  await laterPage.goto("/");
  await expect(laterPage).toHaveURL("/ar");
  await later.close();
});

test("a shared link doesn't change the remembered language", async ({ page }) => {
  await page.goto("/en");
  await switcher(page, en.m).click();
  await expect(page).toHaveURL("/ar");

  await page.goto("/en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.goto("/");
  await expect(page).toHaveURL("/ar");
});

test("an invalid remembered language means Arabic", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "NEXT_LOCALE", value: "fr", url: baseURL! }]);
  await page.goto("/");
  await expect(page).toHaveURL("/ar");
});

test("works with the keyboard and names its language", async ({ page }) => {
  await page.goto("/ar");
  await expect(switcher(page, ar.m)).toHaveAttribute("lang", "en");
  await switcher(page, ar.m).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("still switches and remembers", async ({ page }) => {
    await page.goto("/ar");
    await switcher(page, ar.m).click();
    await expect(page).toHaveURL("/en");
    await page.goto("/");
    await expect(page).toHaveURL("/en");
  });
});
