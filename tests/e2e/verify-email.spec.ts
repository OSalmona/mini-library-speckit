import { expect } from "@playwright/test";
import { linkIn, waitForEmail } from "../setup/inbox";
import { checkScreen, locales, registerIn, submitButton, test } from "./helpers";

for (const { locale, m } of locales) {
  test(`${locale}: confirms the address from the inbox`, async ({ page }) => {
    const { email } = await registerIn(page, locale, m);
    const notice = page.getByRole("region", { name: m.VerificationNotice.label });
    await expect(notice).toBeVisible();

    await notice.getByRole("button", { name: m.VerificationNotice.resend }).click();
    await expect(notice.getByRole("status")).toHaveText(m.VerificationNotice.sent);
    const link = linkIn(await waitForEmail(email, 2));

    // Opening the link changes nothing.
    const response = await page.goto(link.pathname + link.search);
    expect(response!.status()).toBe(200);
    await expect(page.locator('meta[name="referrer"]')).toHaveAttribute("content", "same-origin");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(notice).toBeVisible();
    await checkScreen(page);

    await submitButton(page, m.VerifyEmail.submit).click();
    await expect(page.getByText(m.VerifyEmail.done)).toBeVisible();
    await expect(notice).toHaveCount(0);

    await page.goto(link.pathname + link.search);
    await submitButton(page, m.VerifyEmail.submit).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(m.auth.linkInvalid);
  });
}

const [, { m }] = locales;

test("a link without a token is invalid", async ({ page }) => {
  await page.goto("/en/verify-email");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(m.auth.linkInvalid);
});

test("confirms without JavaScript, from a browser that isn't logged in", async ({
  page,
  browser,
  baseURL,
}) => {
  const { email } = await registerIn(page, "en", m);
  const link = linkIn(await waitForEmail(email));
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const other = await context.newPage();
  await other.goto(link.pathname + link.search);
  await submitButton(other, m.VerifyEmail.submit).click();
  await expect(other.getByText(m.VerifyEmail.done)).toBeVisible();
  await context.close();
});
