"use server";

import { hasLocale } from "next-intl";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { withLocale } from "@/i18n/locale-path";
import { LOCALE_COOKIE, LOCALE_COOKIE_OPTIONS, routing } from "@/i18n/routing";
import type { ActionResult, FormResult } from "@/lib/action-result";
import { clientIp } from "@/lib/client-ip";
import {
  linkToken,
  loginSchema,
  registerSchema,
  requestPasswordResetSchema,
  resetPasswordSchema,
} from "@/lib/schemas/auth";
import { toFieldErrors } from "@/lib/schemas/errors";
import { setLocaleSchema } from "@/lib/schemas/locale";
import {
  register,
  requestPasswordReset,
  resendVerification,
  resetPassword,
  signIn,
  signOut,
  verifyEmail,
} from "@/server/services/auth";
import { requireMember } from "@/server/session";

type Next = { location: string };

const LINK_INVALID = { ok: false, error: "auth.linkInvalid" } as const;

const visitorIp = async () => clientIp((await headers()).get("x-forwarded-for"));

const invalid = (error: z.ZodError) =>
  ({ ok: false, error: "validation", fieldErrors: toFieldErrors(error) }) as const;

/** What was typed, to show again. Name every field, and never a password. */
function typed(formData: FormData, names: string[]) {
  const values: Record<string, string> = {};
  for (const name of names) {
    const value = formData.get(name);
    if (typeof value === "string") values[name] = value;
  }
  return { values };
}

/** Opens the next page: the browser does it when scripts run (see useFormAction). */
function open(location: string, scripted: boolean): FormResult<Next> {
  revalidatePath("/", "layout"); // The header shows who is logged in (T300-R8).
  if (scripted) return { ok: true, data: { location } };
  redirect(location);
}

/** PUBLIC action: creates a member account and logs in. */
export async function registerAction(
  _previous: FormResult<Next> | null,
  formData: FormData,
): Promise<FormResult<Next>> {
  const keep = typed(formData, ["name", "email", "phone", "nationalId"]);
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ...invalid(parsed.error), ...keep };

  const { name, email, phone, nationalId, password, locale, returnTo, scripted } = parsed.data;
  const result = await register(
    { name, email, phone, nationalId, password, locale },
    await visitorIp(),
  );
  if (!result.ok) return { ...result, ...keep };
  return open(withLocale(returnTo, locale), scripted);
}

/** PUBLIC action. */
export async function loginAction(
  _previous: FormResult<Next> | null,
  formData: FormData,
): Promise<FormResult<Next>> {
  const keep = typed(formData, ["email"]);
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ...invalid(parsed.error), ...keep };

  const { email, password, returnTo, scripted } = parsed.data;
  const result = await signIn({ email, password }, await visitorIp());
  if (!result.ok) return { ...result, ...keep };

  // A language that this browser remembers wins over the account's (FR-037).
  const cookieStore = await cookies();
  let { locale } = parsed.data;
  if (!hasLocale(routing.locales, cookieStore.get(LOCALE_COOKIE)?.value)) {
    locale = result.data.locale;
    cookieStore.set(LOCALE_COOKIE, locale, LOCALE_COOKIE_OPTIONS);
  }
  return open(withLocale(returnTo, locale), scripted);
}

/** PUBLIC action: does nothing if nobody is logged in. */
export async function logoutAction(formData: FormData): Promise<void> {
  const locale = setLocaleSchema.shape.locale
    .catch(routing.defaultLocale)
    .parse(formData.get("locale"));
  await signOut(await headers());
  open(`/${locale}`, false);
}

/** PUBLIC action: the token is the permission. */
export async function verifyEmailAction(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const token = linkToken.safeParse(formData.get("token"));
  if (!token.success) return LINK_INVALID;
  const result = await verifyEmail(token.data);
  if (result.ok) revalidatePath("/", "layout"); // Removes the notice.
  return result;
}

/** PROTECTED action: any logged-in user, for their own address. */
export async function resendVerificationAction(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = setLocaleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { locale, returnTo } = parsed.data;
  const user = await requireMember({ locale, returnTo, extend: true });
  return resendVerification(user, await visitorIp());
}

/** PUBLIC action: the answer never shows whether the account exists. */
export async function requestPasswordResetAction(
  _previous: FormResult | null,
  formData: FormData,
): Promise<FormResult> {
  const keep = typed(formData, ["email"]);
  const parsed = requestPasswordResetSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ...invalid(parsed.error), ...keep };
  const result = await requestPasswordReset(parsed.data, await visitorIp());
  return result.ok ? result : { ...result, ...keep };
}

/** PUBLIC action: the token is the permission. */
export async function resetPasswordAction(
  _previous: FormResult | null,
  formData: FormData,
): Promise<FormResult> {
  const token = linkToken.safeParse(formData.get("token"));
  if (!token.success) return LINK_INVALID;
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error);
  return resetPassword({ token: token.data, password: parsed.data.password }, await visitorIp());
}
