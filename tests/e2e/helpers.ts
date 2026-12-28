import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import ar from "../../messages/ar.json" with { type: "json" };
import en from "../../messages/en.json" with { type: "json" };

export const locales = [
  { locale: "ar", dir: "rtl", other: "en", m: ar },
  { locale: "en", dir: "ltr", other: "ar", m: en },
] as const;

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
