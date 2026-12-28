import "server-only";
import type { AppLocale } from "@/i18n/routing";
import { updateLocale } from "@/server/repositories/users";

/** Remembers the language for the user's emails and new devices (FR-032). */
export async function saveLocale(userId: string, locale: AppLocale): Promise<void> {
  await updateLocale(userId, locale);
}
