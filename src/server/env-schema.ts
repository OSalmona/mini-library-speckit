import "server-only";
import { z } from "zod";

const optionalText = z
  .string()
  .optional()
  .transform((value) => value || undefined);

const LOCAL_HOSTS = ["localhost", "127.0.0.1"];

/** An origin with no path. HTTPS, unless the host is this computer. */
const siteAddress = z
  .url({ protocol: /^https?$/, abort: true })
  .refine((value) => {
    const url = new URL(value);
    const secure = url.protocol === "https:" || LOCAL_HOSTS.includes(url.hostname);
    return secure && url.href === `${url.origin}/`;
  })
  .transform((value) => new URL(value).origin);

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  SMTP_HOST: z.string().min(1),
  SMTP_PORT: z.string().min(1).pipe(z.coerce.number<string>().int().min(1).max(65535)),
  SMTP_USER: optionalText,
  SMTP_PASS: optionalText,
  // "name@host" or "Display name <name@host>"
  SMTP_FROM: z.string().regex(/^(?:[^<>]*<[^<>@\s]+@[^<>@\s]+>|[^<>@\s]+@[^<>@\s]+)$/),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: siteAddress,
});

export type Env = z.infer<typeof schema>;

/** Validates settings. The error names every bad setting but never its value. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const parsed = schema.safeParse(source);
  const problems = new Map<string, string>();

  for (const issue of parsed.error?.issues ?? []) {
    const name = String(issue.path[0]);
    problems.set(name, source[name] ? "is malformed" : "is missing");
  }
  if (Boolean(source.SMTP_USER) !== Boolean(source.SMTP_PASS)) {
    const missing = source.SMTP_USER ? "SMTP_PASS" : "SMTP_USER";
    problems.set(missing, "is missing (set both SMTP_USER and SMTP_PASS, or neither)");
  }
  if (
    source.NODE_ENV !== "production" &&
    source.SMTP_HOST &&
    !LOCAL_HOSTS.includes(source.SMTP_HOST)
  ) {
    problems.set("SMTP_HOST", "must be local outside production (T600-R6)");
  }

  if (!parsed.success || problems.size > 0) {
    const list = [...problems].map(([name, problem]) => `  - ${name} ${problem}`);
    throw new Error(`Invalid settings. See .env.example.\n${list.join("\n")}`);
  }
  return parsed.data;
}
