import "server-only";
import { createTransport } from "nodemailer";
import { env } from "@/server/env";
import { logSecurityEvent } from "@/server/security-log";

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Named in the log if sending fails. */
  accountId?: string;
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
export async function sendEmail({
  accountId,
  ...message
}: EmailMessage): Promise<SendEmailResult> {
  try {
    await transport.sendMail({ from: env.SMTP_FROM, ...message });
    return { ok: true };
  } catch (error) {
    // The error's text can contain addresses, so only its code is logged (T700-R7).
    const code = (error as { code?: unknown } | null)?.code;
    logSecurityEvent({
      event: "email-failed",
      accountId,
      code: typeof code === "string" ? code : "UNKNOWN",
    });
    return { ok: false };
  }
}
