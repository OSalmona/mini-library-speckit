import { getTranslations } from "next-intl/server";
import { getCurrentUser } from "@/server/session";
import { ResendVerificationForm } from "./resend-verification-form";

/** Reminds unverified users on every page (P002-FR09). Must sit inside <Suspense>. */
export async function VerificationNotice() {
  const user = await getCurrentUser();
  if (!user || user.emailVerified) return null;
  const t = await getTranslations("VerificationNotice");
  return (
    <section aria-label={t("label")} className="border-b border-border bg-accent text-accent-foreground">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <p>{t("text")}</p>
        <ResendVerificationForm />
      </div>
    </section>
  );
}
