import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import type { AppLocale } from "@/i18n/routing";
import { type CurrentUser, getSessionUser } from "@/server/services/auth";

type Access = {
  locale: AppLocale;
  /** Where to go after login: the address of this page. */
  returnTo: string;
  /** Actions pass true. Pages can't set cookies, so src/proxy.ts extends for them. */
  extend?: boolean;
};

// A plain boolean, because `cache` compares objects by identity.
const readUser = cache(async (extend: boolean) => getSessionUser(await headers(), { extend }));

/** The logged-in user, or null. In pages, call it inside <Suspense>. */
export const getCurrentUser = ({ extend = false } = {}) => readUser(extend);

/** Any logged-in user, librarians included. Sends visitors to login (P002-FR19). */
export async function requireMember({ locale, returnTo, extend }: Access): Promise<CurrentUser> {
  const user = await getCurrentUser({ extend });
  if (!user) redirect(`/${locale}/login?returnTo=${encodeURIComponent(returnTo)}`);
  return user;
}

/** A librarian. Members get the not-found page. */
export async function requireLibrarian(access: Access): Promise<CurrentUser> {
  const user = await requireMember(access);
  if (user.role !== "LIBRARIAN") notFound();
  return user;
}
