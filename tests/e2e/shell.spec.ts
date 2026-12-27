import { expect, test } from "@playwright/test";
import { checkScreen, locales } from "./helpers";

for (const { locale, m } of locales) {
  test.describe(locale, () => {
    test.beforeEach(({ page }) => page.goto(`/${locale}`));

    test("has the shared header and navigation", async ({ page }) => {
      const header = page.getByRole("banner");
      await expect(header.getByRole("link", { name: m.App.name })).toBeVisible();
      const nav = header.getByRole("navigation", { name: m.Nav.label });
      await expect(nav.getByRole("link")).toHaveCount(1);
      await expect(nav.getByRole("link", { name: m.Nav.home })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await expect(page.getByRole("main")).toHaveCount(1);
    });

    test("fits every width and meets WCAG 2.2 AA", ({ page }) => checkScreen(page));

    test("the skip link moves focus to the content", async ({ page }) => {
      const link = page.getByRole("link", { name: m.App.skipToContent });
      await link.focus();
      await expect(link).toBeInViewport();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("main")).toBeFocused();
    });
  });
}

test.describe("device set to dark", () => {
  test.use({ colorScheme: "dark" });

  test("the app stays light", async ({ page }) => {
    await page.goto("/ar");
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  });
});
