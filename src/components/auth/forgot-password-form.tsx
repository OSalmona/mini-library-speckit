"use client";

import { useTranslations } from "next-intl";
import { requestPasswordResetAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { FormError } from "../form-message";
import { useFormAction } from "../use-form-action";

export function ForgotPasswordForm() {
  const t = useTranslations();
  const { formRef, action, pending, result, formError, field } = useFormAction(
    requestPasswordResetAction,
  );
  if (result?.ok) return <p role="status">{t("ForgotPassword.sent")}</p>;

  return (
    <form ref={formRef} action={action} noValidate className="flex flex-col gap-5">
      <p className="text-muted-foreground">{t("ForgotPassword.intro")}</p>
      <FormError error={formError} />
      <FormField
        {...field("email")}
        label={t("Fields.email")}
        type="email"
        dir="ltr"
        autoComplete="username"
        required
      />
      <Button type="submit" disabled={pending}>
        {t("ForgotPassword.submit")}
      </Button>
    </form>
  );
}
