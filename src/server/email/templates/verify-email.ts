import "server-only";
import type { AppLocale } from "@/i18n/routing";
import { linkEmail } from "./link-email";

/** Asks the user to confirm their address. The link lasts 24 hours (P002-D13). */
export const verifyEmailTemplate = (locale: AppLocale, url: string) =>
  linkEmail("verifyEmail", locale, url);
