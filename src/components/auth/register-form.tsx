"use client";

import { useLocale, useTranslations } from "next-intl";
import { registerAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { FormError, NavigationFields } from "../form-message";
import { useFormAction } from "../use-form-action";

export function RegisterForm({ returnTo }: { returnTo: string }) {
  const t = useTranslations();
  const { formRef, action, pending, scripted, formError, field } = useFormAction(registerAction);

  return (
    // noValidate: our own messages, in the page's language, replace the browser's.
    <form ref={formRef} action={action} noValidate className="flex flex-col gap-5">
      <FormError error={formError} />
      <input type="hidden" name="locale" value={useLocale()} />
      <NavigationFields returnTo={returnTo} scripted={scripted} />
      <FormField {...field("name")} label={t("Fields.name")} autoComplete="name" required />
      <FormField
        {...field("email")}
        label={t("Fields.email")}
        type="email"
        dir="ltr"
        autoComplete="email"
        required
      />
      <FormField
        {...field("phone")}
        label={t("Fields.phone")}
        hint={t("Fields.phoneHint")}
        type="tel"
        dir="ltr"
        autoComplete="tel-national"
        required
      />
      <FormField
        {...field("nationalId")}
        label={t("Fields.nationalId")}
        hint={t("Fields.nationalIdHint")}
        inputMode="numeric"
        dir="ltr"
        autoComplete="off"
        required
      />
      <FormField
        {...field("password")}
        label={t("Fields.password")}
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
        {t("Register.submit")}
      </Button>
    </form>
  );
}
