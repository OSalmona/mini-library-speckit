"use client";

import { usePathname } from "next/navigation";
import { Error as ar } from "../../messages/ar.json";
import { Error as en } from "../../messages/en.json";
import { Button, buttonVariants } from "@/components/ui/button";
import { localeFromPath } from "@/i18n/locale-path";
import { localeDirection, routing } from "@/i18n/routing";
import { fontVariables } from "./fonts";
import "./globals.css";

const messages = { ar, en };

/**
 * Shown when the root layout itself fails, so it can't use next-intl and finds
 * the language from the address.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  const locale = localeFromPath(usePathname()) ?? routing.defaultLocale;
  const t = messages[locale];
  return (
    <html lang={locale} dir={localeDirection[locale]} className={fontVariables}>
      <body>
        <title>{t.title}</title>
        <main className="mx-auto max-w-5xl px-4 py-10">
          <h1 className="text-3xl font-semibold">{t.title}</h1>
          <p className="mt-4 text-lg text-muted-foreground">{t.description}</p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Button onClick={() => retry()}>{t.retry}</Button>
            {/* A full page load, because the app's own frame has failed. */}
            <a href={`/${locale}`} className={buttonVariants({ variant: "outline" })}>
              {t.home}
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
