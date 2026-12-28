import "server-only";
import { createTransport } from "nodemailer";
import { env } from "@/server/env";

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export type SendEmailResult = { ok: true } | { ok: false };

const TIMEOUT_MS = 10_000;

const transport = createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465,
  auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  connectionTimeout: TIMEOUT_MS,
  greetingTimeout: TIMEOUT_MS,
  socketTimeout: TIMEOUT_MS,
});

/**
 * Sends one email. A failure is logged and returned, never thrown, so it can't
 * break the action the user is waiting for (T600-R5).
 */
export async function sendEmail(message: EmailMessage): Promise<SendEmailResult> {
  try {
    await transport.sendMail({ from: env.SMTP_FROM, ...message });
    return { ok: true };
  } catch (error) {
    // The error's text can contain addresses, so only its code is logged (T700-R7).
    const code = (error as { code?: unknown } | null)?.code;
    console.error("Email not sent", { code: typeof code === "string" ? code : "UNKNOWN" });
    return { ok: false };
  }
}
