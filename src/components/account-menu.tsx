import { getLocale, getTranslations } from "next-intl/server";
import { logoutAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/server/session";
import { AccountLinks, AccountLinksHere } from "./account-links";

async function LogoutForm() {
  const t = await getTranslations("Account");
  const locale = await getLocale();
  return (
    <form action={logoutAction}>
      <input type="hidden" name="locale" value={locale} />
      <Button type="submit" variant="outline">
        {t("logOut")}
      </Button>
    </form>
  );
}

/** Reads the session, so it must sit inside <Suspense>. */
export async function AccountMenu() {
  const user = await getCurrentUser();
  if (!user) return <AccountLinksHere />;
  const t = await getTranslations("Account");
  return (
    <>
      {user.role === "LIBRARIAN" && (
        <Link
          href="/manage/books"
          className="inline-flex min-h-10 items-center underline-offset-4 hover:underline"
        >
          {t("manageBooks")}
        </Link>
      )}
      <span className="max-w-40 truncate" dir="auto">
        {user.name}
      </span>
      <LogoutForm />
    </>
  );
}

/**
 * Shown until the session is known. Without JavaScript that never happens on a
 * prerendered page, so everything is offered there.
 */
export function AccountMenuFallback() {
  return (
    <noscript>
      <div className="flex flex-wrap items-center gap-4">
        <AccountLinks />
        <LogoutForm />
      </div>
    </noscript>
  );
}
