import { z } from "zod";
import { routing } from "@/i18n/routing";
import { returnTo } from "./return-to";

/** The fields of every form that opens another page when it succeeds. */
export const navigationFields = {
  locale: z.enum(routing.locales, { error: "validation.locale.invalid" }),
  returnTo,
  // "1" when the browser will load the new address itself.
  scripted: z
    .literal("1")
    .optional()
    .catch(undefined)
    .transform((value) => value === "1"),
};

export const setLocaleSchema = z.object(navigationFields);
