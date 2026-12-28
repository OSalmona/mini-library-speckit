"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { retireCopyAction } from "@/actions/books";
import { useFormAction } from "@/components/use-form-action";
import { ConfirmAction } from "./confirm-action";

type Copy = { id: string; code: string; status: "AVAILABLE" | "ON_LOAN" | "RETIRED" };

/** A copy ID: Western digits, left to right, in both languages (T110-R13). */
const CopyCode = ({ code }: { code: string }) => (
  <bdi dir="ltr" className="font-mono">
    {code}
  </bdi>
);

export function CopyList({ copies }: { copies: Copy[] }) {
  const t = useTranslations();
  const locale = useLocale();
  const { action, pending, result, formError } = useFormAction(retireCopyAction);

  // The button that was pressed is gone, so focus goes to the outcome.
  const message = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (result) message.current?.focus();
  }, [result]);
  const refused =
    result && !result.ok ? copies.find(({ id }) => id === result.values?.copyId) : undefined;

  if (copies.length === 0) return <p>{t("ManageBooks.noCopies")}</p>;
  return (
    <>
      {result?.ok && (
        <p ref={message} tabIndex={-1} role="status">
          {t("ManageBooks.copyRetired")} <CopyCode code={result.data.code} />
        </p>
      )}
      {formError && (
        <p
          ref={message}
          tabIndex={-1}
          role="alert"
          className="rounded-md border border-destructive px-4 py-3 text-destructive"
        >
          {refused && (
            <>
              <CopyCode code={refused.code} />:{" "}
            </>
          )}
          {t(formError as Parameters<typeof t>[0])}
        </p>
      )}
      <ul className="divide-y divide-border rounded-md border border-border">
        {copies.map(({ id, code, status }) => (
          <li key={id} className="flex flex-wrap items-start gap-x-6 gap-y-2 px-4 py-3">
            <span className="flex min-h-10 items-center">
              <CopyCode code={code} />
            </span>
            <span className="flex min-h-10 items-center">{t(`ManageBooks.status.${status}`)}</span>
            {status !== "RETIRED" && (
              <div className="ms-auto max-w-sm">
                <ConfirmAction
                  label={t("ManageBooks.retire")}
                  fullLabel={t("ManageBooks.retireCopy", { code })}
                  warning={t("ManageBooks.retireCopyWarning")}
                  action={action}
                  pending={pending}
                >
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="copyId" value={id} />
                </ConfirmAction>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
