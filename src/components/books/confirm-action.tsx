"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Button, buttonVariants } from "@/components/ui/button";

/**
 * Asks before a form is sent, with or without JavaScript (P007-FR05, FR06): the
 * real button only shows after the first one is opened.
 */
export function ConfirmAction({
  label,
  fullLabel = label,
  warning,
  action,
  pending,
  children,
}: {
  label: string;
  /** For screen readers, when several on a page have the same label. */
  fullLabel?: string;
  warning: string;
  action: (formData: FormData) => void;
  pending: boolean;
  /** Hidden fields. */
  children: ReactNode;
}) {
  const t = useTranslations("ManageBooks");
  return (
    <details>
      <summary className={buttonVariants({ variant: "outline", className: "cursor-pointer" })}>
        <span aria-hidden>{label}</span>
        <span className="sr-only">{fullLabel}</span>
      </summary>
      <form action={action} className="mt-2 flex flex-col items-start gap-3">
        <p className="text-sm">{warning}</p>
        {children}
        <Button type="submit" disabled={pending}>
          {t("confirm")}
        </Button>
      </form>
    </details>
  );
}
