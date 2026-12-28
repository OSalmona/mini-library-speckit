import { z } from "zod";

/**
 * A path on this site: one leading slash, no backslash, space or control
 * character. Anything else means the home page.
 */
export const returnTo = z
  .string()
  .max(2048)
  .regex(/^\/(?!\/)[^\\\s\p{Cc}]*$/u)
  .catch("/");
