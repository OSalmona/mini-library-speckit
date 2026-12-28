"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { verifyEmailAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { FormError } from "../form-message";

/** Only pressing the button changes the account, never opening the link (T300-R12). */
export function VerifyEmailForm({ token }: { token?: string }) {
  const t = useTranslations("VerifyEmail");
  const [result, action, pending] = useActionState(verifyEmailAction, null);

  if (result?.ok) {
    return (
      <>
        <p role="status">{t("done")}</p>
        <Link href="/" className="underline underline-offset-4">
          {t("home")}
        </Link>
      </>
    );
  }
  if (!token || result) {
    return (
      <>
        <FormError error={result?.error ?? "auth.linkInvalid"} />
        <p>{t("invalidHint")}</p>
      </>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-5">
      <p>{t("intro")}</p>
      <input type="hidden" name="token" value={token} />
      <Button type="submit" disabled={pending}>
        {t("submit")}
      </Button>
    </form>
  );
}
