"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { useActionState } from "react";
import { resendVerificationAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";

export function ResendVerificationForm() {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const [result, action, pending] = useActionState(resendVerificationAction, null);
  return (
    <form action={action} className="flex flex-wrap items-center gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="returnTo" value={pathname} />
      <Button type="submit" variant="outline" disabled={pending}>
        {t("VerificationNotice.resend")}
      </Button>
      <p role="status">
        {result?.ok && t("VerificationNotice.sent")}
        {result && !result.ok && t(result.error as Parameters<typeof t>[0])}
      </p>
    </form>
  );
}
