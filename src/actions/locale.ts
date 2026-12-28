"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { withLocale } from "@/i18n/locale-path";
import { LOCALE_COOKIE, LOCALE_COOKIE_OPTIONS } from "@/i18n/routing";
import type { ActionResult } from "@/lib/action-result";
import { toFieldErrors } from "@/lib/schemas/errors";
import { setLocaleSchema } from "@/lib/schemas/locale";
import { saveLocale } from "@/server/services/users";
import { getCurrentUser } from "@/server/session";

type SetLocaleResult = ActionResult<{ location: string }>;

/**
 * PUBLIC action: anyone may choose a language. The browser remembers it, and so
 * does the account of a logged-in user (T110-R8).
 */
export async function setLocaleAction(
  _previous: SetLocaleResult | null,
  formData: FormData,
): Promise<SetLocaleResult> {
  const parsed = setLocaleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      ok: false,
      error: "validation",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const { locale, returnTo, scripted } = parsed.data;
  const user = await getCurrentUser({ extend: true });
  if (user) await saveLocale(user.id, locale);
  (await cookies()).set(LOCALE_COOKIE, locale, LOCALE_COOKIE_OPTIONS);

  const location = withLocale(returnTo, locale);
  // A redirect here would swap the page without reloading it, and <html> could
  // lose its `lang` and `dir`. The switcher loads the address in full instead.
  if (scripted) return { ok: true, data: { location } };
  redirect(location);
}
