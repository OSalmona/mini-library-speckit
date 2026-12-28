import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { AuthPage } from "@/components/auth/auth-page";
import { LoginForm } from "@/components/auth/login-form";
import { Link } from "@/i18n/navigation";
import { returnTo as returnToSchema } from "@/lib/schemas/return-to";
import { getCurrentUser } from "@/server/session";

// Rendered in one piece, because streamed parts never show without JavaScript.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Login"))("title") };
}

export default async function LoginPage({ params, searchParams }: PageProps<"/[locale]/login">) {
  if (await getCurrentUser()) redirect(`/${(await params).locale}`);
  const returnTo = returnToSchema.parse((await searchParams).returnTo);
  const t = await getTranslations();
  return (
    <AuthPage title={t("Login.title")}>
      <LoginForm returnTo={returnTo} />
      <p>
        <Link href="/forgot-password" className="underline underline-offset-4">
          {t("Login.forgot")}
        </Link>
      </p>
      <p>
        {t("Login.noAccount")}{" "}
        <Link
          href={{ pathname: "/register", query: { returnTo } }}
          className="underline underline-offset-4"
        >
          {t("Account.register")}
        </Link>
      </p>
    </AuthPage>
  );
}
