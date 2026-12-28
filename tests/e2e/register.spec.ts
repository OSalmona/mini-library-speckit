import { expect } from "@playwright/test";
import { newIdentity } from "../setup/accounts";
import { waitForEmail } from "../setup/inbox";
import {
  checkScreen,
  field,
  fillRegistration,
  locales,
  logoutButton,
  registerIn,
  submitButton,
  test,
} from "./helpers";

const arabicDigits = (value: string) => value.replace(/\d/g, (digit) => "٠١٢٣٤٥٦٧٨٩"[Number(digit)]!);

for (const { locale, m } of locales) {
  test.describe(locale, () => {
    test("creates an account and logs in", async ({ page }) => {
      await page.goto(`/${locale}`);
      await page.getByRole("banner").getByRole("link", { name: m.Account.register }).click();
      const identity = newIdentity();
      const details = await fillRegistration(page, m, {
        ...identity,
        phone: arabicDigits(identity.phone),
        nationalId: arabicDigits(identity.nationalId),
      });
      await submitButton(page, m.Register.submit).click();

      await expect(page).toHaveURL(`/${locale}`);
      await expect(page.getByRole("banner")).toContainText(details.name);
      await expect(logoutButton(page, m)).toBeVisible();
      expect((await waitForEmail(details.email)).Subject).toBe(m.Emails.verifyEmail.subject);

      // Logged-in users have no use for this page.
      await page.goto(`/${locale}/register`);
      await expect(page).toHaveURL(`/${locale}`);
    });

    test("shows each problem next to its field, and keeps the rest", async ({ page }) => {
      await page.goto(`/${locale}/register`);
      const details = await fillRegistration(page, m, { ...newIdentity(), nationalId: "123" });
      await submitButton(page, m.Register.submit).click();

      const nationalId = field(page, m.Fields.nationalId);
      await expect(nationalId).toHaveAttribute("aria-invalid", "true");
      await expect(nationalId).toHaveAccessibleDescription(
        `${m.Fields.nationalIdHint} ${m.validation.nationalId.invalid}`,
      );
      await expect(nationalId).toBeFocused();
      await expect(field(page, m.Fields.email)).toHaveValue(details.email);
      await expect(field(page, m.Fields.password)).toHaveValue("");
      await checkScreen(page);
    });
  });
}

test("names details that are taken", async ({ page, browser, baseURL }) => {
  const [, { m }] = locales;
  const details = await registerIn(page, "en", m);
  const other = await (await browser.newContext({ baseURL })).newPage();
  await other.goto("/en/register");
  await fillRegistration(other, m, { ...details, email: details.email.toUpperCase() });
  await submitButton(other, m.Register.submit).click();
  await expect(other.getByText(m.auth.emailExists)).toBeVisible();
  await expect(other.getByText(m.auth.phoneExists)).toBeVisible();
  await expect(other.getByText(m.auth.nationalIdExists)).toBeVisible();
  await other.context().close();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("keeps what was typed, registers and logs out", async ({ page }) => {
    const [, { m }] = locales;
    await page.goto("/en/register");
    const details = await fillRegistration(page, m, { ...newIdentity(), phone: "123" });
    await submitButton(page, m.Register.submit).click();
    await expect(page.getByText(m.validation.phone.invalid)).toBeVisible();
    await expect(field(page, m.Fields.email)).toHaveValue(details.email);

    await fillRegistration(page, m);
    await submitButton(page, m.Register.submit).click();
    await expect(page).toHaveURL("/en");
    await page.goto("/en/e2e-member");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("member-page");

    await page.goto("/en");
    await logoutButton(page, m).click();
    await expect(page).toHaveURL("/en");
    // Logged in, this page would open the home page instead.
    await page.goto("/en/login");
    await expect(submitButton(page, m.Login.submit)).toBeVisible();
    await page.goto("/en/e2e-member");
    await expect(page.getByText("member-page")).toHaveCount(0);
  });
});
