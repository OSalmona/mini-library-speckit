"use client";

import { useLocale, useTranslations } from "next-intl";
import { restoreBookAction } from "@/actions/books";
import { FormError } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { useFormAction } from "@/components/use-form-action";

export function RestoreForm({ bookId }: { bookId: string }) {
  const t = useTranslations("ManageBooks");
  const { action, pending, scripted, formError } = useFormAction(restoreBookAction);
  return (
    <form action={action} className="flex flex-col items-start gap-3">
      <FormError error={formError} />
      <input type="hidden" name="locale" value={useLocale()} />
      <input type="hidden" name="bookId" value={bookId} />
      {scripted && <input type="hidden" name="scripted" value="1" />}
      <p className="text-sm">{t("restoreHint")}</p>
      <Button type="submit" disabled={pending}>
        {t("restore")}
      </Button>
    </form>
  );
}
