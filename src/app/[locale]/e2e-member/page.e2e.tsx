import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { requireMember } from "@/server/session";

export const instant = false;

/** Only for a logged-in user. Built only when E2E=1 (see next.config.ts). */
export default async function MemberPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const user = await requireMember({ locale, returnTo: `/${locale}/e2e-member?page=2` });
  return <h1>{`member-page ${user.email}`}</h1>;
}
