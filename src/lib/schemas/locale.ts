import { z } from "zod";
import { routing } from "@/i18n/routing";

export const setLocaleSchema = z.object({
  locale: z.enum(routing.locales, { error: "validation.locale.invalid" }),
  // A path on this site: one leading slash, no backslash, space or control
  // character. Anything else means the home page.
  returnTo: z
    .string()
    .max(2048)
    .regex(/^\/(?!\/)[^\\\s\p{Cc}]*$/u)
    .catch("/"),
  // "1" when the browser will load the new address itself.
  scripted: z
    .literal("1")
    .optional()
    .catch(undefined)
    .transform((value) => value === "1"),
});
