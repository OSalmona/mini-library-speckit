"use client";

import { useTranslations } from "next-intl";

/** Announces a failed form. `error` is a message key from an action (T800-R5). */
export function FormError({ error }: { error?: string }) {
  const t = useTranslations();
  if (!error) return null;
  return (
    <p role="alert" className="rounded-md border border-destructive px-4 py-3 text-destructive">
      {t(error as Parameters<typeof t>[0])}
    </p>
  );
}

/** Tells the action which page to open next. */
export function NavigationFields({ returnTo, scripted }: { returnTo: string; scripted: boolean }) {
  return (
    <>
      <input type="hidden" name="returnTo" value={returnTo} />
      {scripted && <input type="hidden" name="scripted" value="1" />}
    </>
  );
}
