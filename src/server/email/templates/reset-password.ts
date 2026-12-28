import "server-only";
import type { AppLocale } from "@/i18n/routing";
import { linkEmail } from "./link-email";

/** Lets the user set a new password. The link lasts 1 hour (P002-D13). */
export const resetPasswordTemplate = (locale: AppLocale, url: string) =>
  linkEmail("resetPassword", locale, url);
