import { expect } from "@playwright/test";
import { linkIn, waitForEmail } from "../setup/inbox";
import {
  checkScreen,
  field,
  locales,
  logIn,
  logoutButton,
  registerIn,
  submitButton,
  test,
} from "./helpers";

const newPassword = "n3w-password";

for (const { locale, m } of locales) {
  test(`${locale}: a new password ends every session`, async ({ page, browser, baseURL }) => {
    const { email, password } = await registerIn(page, locale, m);
    const context = await browser.newContext({ baseURL });
    const other = await context.newPage();
    await other.goto(`/${locale}/login`);
    await logIn(other, m, email, password);
    await expect(logoutButton(other, m)).toBeVisible();

    const visitor = await browser.newContext({ baseURL });
    const reset = await visitor.newPage();
    await reset.goto(`/${locale}/login`);
    await reset.getByRole("link", { name: m.Login.forgot }).click();
    await expect(reset).toHaveURL(`/${locale}/forgot-password`);
    await checkScreen(reset);
    await field(reset, m.Fields.email).fill(email);
    await submitButton(reset, m.ForgotPassword.submit).click();
    await expect(reset.getByText(m.ForgotPassword.sent)).toBeVisible();

    const link = linkIn(await waitForEmail(email, 2));
    expect(link.pathname).toBe(`/${locale}/reset-password`);
    await reset.goto(link.pathname + link.search);
    await checkScreen(reset);
    const save = async () => {
      await field(reset, m.Fields.newPassword).fill(newPassword);
      await field(reset, m.Fields.confirmPassword).fill(newPassword);
      await submitButton(reset, m.ResetPassword.submit).click();
    };
    await save();
    await expect(reset.getByText(m.ResetPassword.done)).toBeVisible();

    for (const browserPage of [page, other]) {
      await browserPage.goto(`/${locale}/e2e-member`);
      await expect(browserPage).toHaveURL(/\/login\?returnTo=/);
    }

    // The link works once.
    await reset.goto(link.pathname + link.search);
    await save();
    await expect(reset.getByRole("main").getByRole("alert")).toHaveText(m.auth.linkInvalid);

    await reset.goto(`/${locale}/login`);
    await logIn(reset, m, email, newPassword);
    await expect(logoutButton(reset, m)).toBeVisible();
    // The reset also confirmed the address (P002-D18).
    await expect(
      reset.getByRole("region", { name: m.VerificationNotice.label }),
    ).toHaveCount(0);
    await context.close();
    await visitor.close();
  });
}
