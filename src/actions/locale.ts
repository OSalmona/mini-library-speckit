"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { withLocale } from "@/i18n/locale-path";
import { LOCALE_COOKIE } from "@/i18n/routing";
import type { ActionResult } from "@/lib/action-result";
import { toFieldErrors } from "@/lib/schemas/errors";
import { setLocaleSchema } from "@/lib/schemas/locale";

type SetLocaleResult = ActionResult<{ location: string }>;

const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * PUBLIC action: anyone may choose a language, so there is no session check.
 * It calls no service because it only writes a cookie (specs/001 plan.md,
 * Complexity Tracking).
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
  // Not `Secure`: it holds nothing sensitive, and some browsers refuse secure
  // cookies on local HTTP.
  (await cookies()).set(LOCALE_COOKIE, locale, {
    maxAge: ONE_YEAR,
    path: "/",
    sameSite: "lax",
    httpOnly: true,
  });

  const location = withLocale(returnTo, locale);
  // A redirect here would swap the page without reloading it, and <html> could
  // lose its `lang` and `dir`. The switcher loads the address in full instead.
  if (scripted) return { ok: true, data: { location } };
  redirect(location);
}
