import { expect, test } from "@playwright/test";
import { locales } from "./helpers";

for (const browserLocale of ["ar-EG", "en-US", "fr-FR"]) {
  test.describe(`browser set to ${browserLocale}`, () => {
    test.use({ locale: browserLocale });

    test("the site root opens in Arabic", async ({ page }) => {
      await page.goto("/");
      await expect(page).toHaveURL("/ar");
      await expect(page.locator("html")).toHaveAttribute("lang", "ar");
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    });
  });
}

for (const { locale, dir, m } of locales) {
  test(`/${locale} has the right language and direction`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.locator("html")).toHaveAttribute("dir", dir);
    await expect(page).toHaveTitle(m.App.name);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(m.Home.title);
  });
}

test("an address without a language keeps its path and query", async ({ request }) => {
  const response = await request.get("/books?q=x", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers().location).toMatch(/\/ar\/books\?q=x$/);
});
