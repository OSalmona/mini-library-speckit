import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { AuthPage } from "@/components/auth/auth-page";
import { RegisterForm } from "@/components/auth/register-form";
import { Link } from "@/i18n/navigation";
import { returnTo as returnToSchema } from "@/lib/schemas/return-to";
import { getCurrentUser } from "@/server/session";

// Rendered in one piece, because streamed parts never show without JavaScript.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Register"))("title") };
}

export default async function RegisterPage({
  params,
  searchParams,
}: PageProps<"/[locale]/register">) {
  if (await getCurrentUser()) redirect(`/${(await params).locale}`);
  const returnTo = returnToSchema.parse((await searchParams).returnTo);
  const t = await getTranslations();
  return (
    <AuthPage title={t("Register.title")}>
      <RegisterForm returnTo={returnTo} />
      <p>
        {t("Register.haveAccount")}{" "}
        <Link
          href={{ pathname: "/login", query: { returnTo } }}
          className="underline underline-offset-4"
        >
          {t("Account.logIn")}
        </Link>
      </p>
    </AuthPage>
  );
}
