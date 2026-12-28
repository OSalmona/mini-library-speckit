"use client";

import { useLocale, useTranslations } from "next-intl";
import { addCopiesAction } from "@/actions/books";
import { FormError } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { useFormAction } from "@/components/use-form-action";

export function AddCopiesForm({ bookId }: { bookId: string }) {
  const t = useTranslations("ManageBooks");
  const { formRef, action, pending, result, formError, field } = useFormAction(addCopiesAction);
  const { defaultValue = "1", ...copies } = field("copies");
  return (
    <form ref={formRef} action={action} noValidate className="flex max-w-xs flex-col gap-3">
      <FormError error={formError} />
      <input type="hidden" name="locale" value={useLocale()} />
      <input type="hidden" name="bookId" value={bookId} />
      <FormField
        {...copies}
        defaultValue={defaultValue}
        label={t("addCopiesCount")}
        inputMode="numeric"
        autoComplete="off"
        required
      />
      <Button type="submit" variant="outline" disabled={pending}>
        {t("addCopies")}
      </Button>
      {result?.ok && <p role="status">{t("copiesAdded", { count: result.data.count })}</p>}
    </form>
  );
}
