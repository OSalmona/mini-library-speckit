"use client";

import { useTranslations } from "next-intl";
import { resetPasswordAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Link } from "@/i18n/navigation";
import { FormError } from "../form-message";
import { useFormAction } from "../use-form-action";

/** Without a token, or once the link is refused, it offers a new link. */
export function ResetPasswordForm({ token }: { token?: string }) {
  const t = useTranslations();
  const { formRef, action, pending, result, formError, field } = useFormAction(resetPasswordAction);

  if (result?.ok) {
    return (
      <>
        <p role="status">{t("ResetPassword.done")}</p>
        <Link href="/login" className="underline underline-offset-4">
          {t("Account.logIn")}
        </Link>
      </>
    );
  }
  if (!token || formError === "auth.linkInvalid") {
    return (
      <>
        <FormError error="auth.linkInvalid" />
        <Link href="/forgot-password" className="underline underline-offset-4">
          {t("ResetPassword.newLink")}
        </Link>
      </>
    );
  }
  return (
    <form ref={formRef} action={action} noValidate className="flex flex-col gap-5">
      <FormError error={formError} />
      <input type="hidden" name="token" value={token} />
      <FormField
        {...field("password")}
        label={t("Fields.newPassword")}
        hint={t("Fields.passwordHint")}
        type="password"
        dir="ltr"
        autoComplete="new-password"
        required
      />
      <FormField
        {...field("confirmPassword")}
        label={t("Fields.confirmPassword")}
        type="password"
        dir="ltr"
        autoComplete="new-password"
        required
      />
      <Button type="submit" disabled={pending}>
        {t("ResetPassword.submit")}
      </Button>
    </form>
  );
}
