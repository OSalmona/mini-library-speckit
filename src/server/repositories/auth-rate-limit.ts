import "server-only";
import { db } from "@/server/db";

/**
 * Counts one attempt and returns how many there are in the current window
 * (database.md T14). It commits on its own, so a later failure never undoes it.
 */
export async function countAttempt(
  flow: string,
  clientIp: string,
  windowMinutes: number,
): Promise<number> {
  const [row] = await db.$queryRaw<{ attempts: number }[]>`
    INSERT INTO auth_rate_limit AS r (flow, client_ip, window_start, attempts)
    VALUES (${flow}, ${clientIp}, now(), 1)
    ON CONFLICT (flow, client_ip) DO UPDATE
       SET attempts     = CASE WHEN r.window_start <= now() - make_interval(mins => ${windowMinutes}::int)
                               THEN 1 ELSE r.attempts + 1 END,
           window_start = CASE WHEN r.window_start <= now() - make_interval(mins => ${windowMinutes}::int)
                               THEN now() ELSE r.window_start END
    RETURNING attempts`;
  return row!.attempts;
}

/** Forgets addresses after 24 hours (T510-R9). Rows in use are left for later. */
export async function deleteExpiredAttempts(): Promise<void> {
  await db.$executeRaw`
    DELETE FROM auth_rate_limit
     WHERE (flow, client_ip) IN (
       SELECT flow, client_ip FROM auth_rate_limit
        WHERE window_start < now() - interval '24 hours'
          FOR UPDATE SKIP LOCKED)`;
}
