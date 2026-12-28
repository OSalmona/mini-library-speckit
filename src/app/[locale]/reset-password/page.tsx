import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthPage } from "@/components/auth/auth-page";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { linkToken } from "@/lib/schemas/auth";

// Rendered in one piece, because streamed parts never show without JavaScript.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: (await getTranslations("ResetPassword"))("title"),
    // The address holds the token, so keep it from other sites and searches.
    // "no-referrer" would also hide the origin, which Server Actions check.
    referrer: "same-origin",
    robots: { index: false },
  };
}

export default async function ResetPasswordPage({ searchParams }: PageProps<"/[locale]/reset-password">) {
  const t = await getTranslations("ResetPassword");
  const token = linkToken.safeParse((await searchParams).token);
  return (
    <AuthPage title={t("title")}>
      <ResetPasswordForm token={token.data} />
    </AuthPage>
  );
}
