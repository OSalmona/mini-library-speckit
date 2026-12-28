import { expect } from "@playwright/test";
import { newIp } from "../setup/accounts";
import {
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
  test(`${locale}: a locked account looks like an unknown one`, async ({ page }) => {
    const { email, password } = await registerIn(page, locale, m);
    await logoutButton(page, m).click();
    await expect(loginLink(page, m)).toBeVisible();
    await page.goto(`/${locale}/login`);
    const alert = page.getByRole("main").getByRole("alert");

    const attempt = async (address: string, secret: string) => {
      await logIn(page, m, address, secret);
      // The email is filled in again once the answer has arrived.
      await expect(field(page, m.Fields.password)).toHaveValue("");
      await expect(submitButton(page, m.Login.submit)).toBeEnabled();
      await expect(alert).toHaveText(m.auth.invalidCredentials);
    };
    await attempt("nobody@example.com", "x");
    for (let i = 0; i < 5; i++) await attempt(email, "wr0ng-password");
    await attempt(email, password);
  });

  test(`${locale}: too many attempts from one address`, async ({ page }) => {
    await page.setExtraHTTPHeaders({ "x-forwarded-for": newIp() });
    await page.goto(`/${locale}/forgot-password`);
    const main = page.getByRole("main");
    for (let i = 0; i < 6; i++) {
      await page.goto(`/${locale}/forgot-password`);
      await field(page, m.Fields.email).fill("nobody@example.com");
      await submitButton(page, m.ForgotPassword.submit).click();
      await expect(main.getByRole(i < 5 ? "status" : "alert")).toHaveText(
        i < 5 ? m.ForgotPassword.sent : m.auth.tooManyAttempts,
      );
    }
  });
}
