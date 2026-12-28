import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { VerificationNotice } from "@/components/verification-notice";
import { localeDirection, routing } from "@/i18n/routing";
import { fontVariables } from "../fonts";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = { colorScheme: "light" };

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("App");
  return {
    title: { default: t("name"), template: `%s | ${t("name")}` },
    description: t("description"),
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await getLocale();
  const t = await getTranslations("App");
  const all = await getMessages();
  // Only what client components need is sent to the browser.
  const messages = {
    Nav: all.Nav,
    LanguageSwitcher: all.LanguageSwitcher,
    Account: all.Account,
    VerificationNotice: all.VerificationNotice,
    Fields: all.Fields,
    Register: all.Register,
    Login: all.Login,
    ForgotPassword: all.ForgotPassword,
    ResetPassword: all.ResetPassword,
    VerifyEmail: all.VerifyEmail,
    BookFields: all.BookFields,
    ManageBooks: all.ManageBooks,
    Error: all.Error,
    validation: all.validation,
    auth: all.auth,
    books: all.books,
  };

  return (
    <html lang={locale} dir={localeDirection[locale]} className={fontVariables}>
      <body className="flex min-h-dvh flex-col antialiased">
        <NextIntlClientProvider messages={messages}>
          <a
            href="#content"
            className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-10 focus:rounded-md focus:bg-background focus:px-4 focus:py-2"
          >
            {t("skipToContent")}
          </a>
          <SiteHeader />
          <Suspense>
            <VerificationNotice />
          </Suspense>
          <main
            id="content"
            tabIndex={-1}
            className="mx-auto w-full max-w-5xl flex-1 px-4 py-10"
          >
            {children}
          </main>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
