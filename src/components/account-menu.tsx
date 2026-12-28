import { getLocale, getTranslations } from "next-intl/server";
import { logoutAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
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
  return (
    <>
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
