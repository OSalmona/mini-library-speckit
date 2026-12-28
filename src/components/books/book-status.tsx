"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { retireBookAction } from "@/actions/books";
import { FormError } from "@/components/form-message";
import { useFormAction } from "@/components/use-form-action";
import { ConfirmAction } from "./confirm-action";
import { RestoreForm } from "./restore-form";

/** Retires a book, or restores a retired one. */
export function BookStatus({ bookId, retired }: { bookId: string; retired: boolean }) {
  const t = useTranslations("ManageBooks");
  const locale = useLocale();
  const { action, pending, result, formError } = useFormAction(retireBookAction);

  // The button that was pressed is gone, so focus goes to the outcome.
  const message = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (result?.ok) message.current?.focus();
  }, [result]);

  if (retired) {
    return (
      <>
        {result?.ok && (
          <p ref={message} tabIndex={-1} role="status">
            {t("bookRetired")}
          </p>
        )}
        <RestoreForm bookId={bookId} />
      </>
    );
  }
  return (
    <>
      <FormError error={formError} />
      <ConfirmAction
        label={t("retireBook")}
        warning={t("retireBookWarning")}
        action={action}
        pending={pending}
      >
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="bookId" value={bookId} />
      </ConfirmAction>
    </>
  );
}
