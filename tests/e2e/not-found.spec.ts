import { expect, test } from "@playwright/test";
import { checkScreen, locales, switcher } from "./helpers";

for (const { locale, other, m } of locales) {
  test(`an unknown address under /${locale}`, async ({ page }) => {
    const response = await page.goto(`/${locale}/unknown/page`);
    expect(response?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(m.NotFound.title);
    await checkScreen(page);

    await switcher(page, m).click();
    await expect(page).toHaveURL(`/${other}/unknown/page`);
    await expect(page.locator("html")).toHaveAttribute("lang", other);
  });

  test(`the home link under /${locale}`, async ({ page }) => {
    await page.goto(`/${locale}/unknown`);
    await page.getByRole("link", { name: m.NotFound.home }).click();
    await expect(page).toHaveURL(`/${locale}`);
  });
}

test("an unsupported language uses the remembered one", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "NEXT_LOCALE", value: "en", url: baseURL! }]);
  await page.goto("/fr/books");
  await expect(page).toHaveURL("/en/fr/books");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(locales[1].m.NotFound.title);
});

test("an unknown file gets the localised page", async ({ page }) => {
  const response = await page.goto("/unknown.txt");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(locales[0].m.NotFound.title);
});
