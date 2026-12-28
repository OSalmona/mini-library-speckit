import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { requireLibrarian } from "@/server/session";

export const instant = false;

/** Only for a librarian. Built only when E2E=1 (see next.config.ts). */
export default async function LibrarianPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const user = await requireLibrarian({ locale, returnTo: `/${locale}/e2e-librarian?page=2` });
  return <h1>{`librarian-page ${user.email}`}</h1>;
}
