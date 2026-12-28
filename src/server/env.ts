import "server-only";
import { parseEnv } from "./env-schema";

/** Validated settings (T800-R10). Use this instead of `process.env`. */
export const env = parseEnv(process.env);
