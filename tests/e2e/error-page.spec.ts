import { expect, test } from "@playwright/test";
import { checkScreen, locales, switcher } from "./helpers";

for (const { locale, other, m } of locales) {
  test(`a failing page under /${locale}`, async ({ page }) => {
    await page.goto(`/${locale}/e2e-error`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(m.Error.title);
    await expect(page.getByRole("button", { name: m.Error.retry })).toBeVisible();
    await expect(page.getByRole("link", { name: m.Error.home })).toHaveAttribute(
      "href",
      `/${locale}`,
    );
    expect(await page.content()).not.toContain("e2e-secret-detail");
    await checkScreen(page);

    await switcher(page, m).click();
    await expect(page).toHaveURL(`/${other}/e2e-error`);
    await expect(page.locator("html")).toHaveAttribute("lang", other);
  });
}
