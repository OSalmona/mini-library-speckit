"use client";

import { useLocale, useTranslations } from "next-intl";
import { loginAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { FormError, NavigationFields } from "../form-message";
import { useFormAction } from "../use-form-action";

export function LoginForm({ returnTo }: { returnTo: string }) {
  const t = useTranslations();
  const { formRef, action, pending, scripted, formError, field } = useFormAction(loginAction);

  return (
    <form ref={formRef} action={action} noValidate className="flex flex-col gap-5">
      <FormError error={formError} />
      <input type="hidden" name="locale" value={useLocale()} />
      <NavigationFields returnTo={returnTo} scripted={scripted} />
      <FormField
        {...field("email")}
        label={t("Fields.email")}
        type="email"
        dir="ltr"
        autoComplete="username"
        required
      />
      <FormField
        {...field("password")}
        label={t("Fields.password")}
        type="password"
        dir="ltr"
        autoComplete="current-password"
        required
      />
      <Button type="submit" disabled={pending}>
        {t("Login.submit")}
      </Button>
    </form>
  );
}
