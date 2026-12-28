import "server-only";

export type SecurityEvent =
  | { event: "account-locked"; accountId: string }
  | { event: "limit-reached"; flow: string }
  | { event: "password-reset"; accountId: string }
  | { event: "email-failed"; accountId?: string; code: string };

/**
 * Writes one JSON line per event (specs/002 FR-035). Only the fields above may
 * be logged: never an email or network address, phone, National ID or token.
 */
export function logSecurityEvent(event: SecurityEvent): void {
  console.info(JSON.stringify({ time: new Date().toISOString(), ...event }));
}
