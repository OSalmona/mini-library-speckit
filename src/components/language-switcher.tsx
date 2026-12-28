"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useActionState, useEffect, useSyncExternalStore } from "react";
import { setLocaleAction } from "@/actions/locale";
import { Button } from "@/components/ui/button";

const noSubscription = () => () => {};

export function LanguageSwitcherForm({ returnTo }: { returnTo: string }) {
  const t = useTranslations();
  const target = useLocale() === "ar" ? "en" : "ar";
  const [result, action, pending] = useActionState(setLocaleAction, null);
  // False in the server's HTML, so without JavaScript the action redirects.
  const scripted = useSyncExternalStore(noSubscription, () => true, () => false);

  useEffect(() => {
    if (result?.ok) window.location.assign(result.data.location);
  }, [result]);

  return (
    <form action={action}>
      <input type="hidden" name="locale" value={target} />
      <input type="hidden" name="returnTo" value={returnTo} />
      {scripted && <input type="hidden" name="scripted" value="1" />}
      {/* The language's own name, so its readers recognise it. */}
      <Button type="submit" variant="outline" lang={target} disabled={pending}>
        {t("LanguageSwitcher.switchTo")}
      </Button>
      {result && !result.ok && (
        <p role="alert">{t("validation.locale.invalid")}</p>
      )}
    </form>
  );
}

function WithQuery({ pathname }: { pathname: string }) {
  const query = useSearchParams().toString();
  return (
    <LanguageSwitcherForm returnTo={query ? `${pathname}?${query}` : pathname} />
  );
}

export function LanguageSwitcher() {
  const pathname = usePathname();
  return (
    // Prerendered pages don't know the query, so without JavaScript only the
    // path is kept.
    <Suspense fallback={<LanguageSwitcherForm returnTo={pathname} />}>
      <WithQuery pathname={pathname} />
    </Suspense>
  );
}
