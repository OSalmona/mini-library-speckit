import "server-only";
import { db } from "@/server/db";

type Identity = { email: string; phone: string; nationalId: string };

/** Which of these details already belong to an account (BR-07, BR-10, BR-11). */
export async function findTakenIdentity({
  email,
  phone,
  nationalId,
}: Identity): Promise<Record<keyof Identity, boolean>> {
  const [byEmail, byPhone, byNationalId] = await Promise.all([
    db.user.count({ where: { email } }),
    db.user.count({ where: { phone } }),
    db.user.count({ where: { nationalId } }),
  ]);
  return { email: byEmail > 0, phone: byPhone > 0, nationalId: byNationalId > 0 };
}

export async function findLoginState(
  email: string,
): Promise<{ id: string; locked: boolean } | undefined> {
  const [row] = await db.$queryRaw<{ id: string; locked: boolean }[]>`
    SELECT id, COALESCE(locked_until > now(), false) AS locked
      FROM "user" WHERE email = ${email}::citext`;
  return row;
}

/**
 * Counts a failed login, and returns true if this one locked the account. One
 * atomic statement, which changes nothing while the account is locked
 * (specs/002 research R7).
 */
export async function recordFailedLogin(
  userId: string,
  { maxFailures, lockMinutes }: { maxFailures: number; lockMinutes: number },
): Promise<boolean> {
  const [row] = await db.$queryRaw<{ locked: boolean }[]>`
    UPDATE "user"
       SET failed_login_count = CASE WHEN locked_until IS NOT NULL THEN 1
                                     ELSE failed_login_count + 1 END,
           locked_until       = CASE WHEN locked_until IS NULL
                                      AND failed_login_count + 1 >= ${maxFailures}::int
                                     THEN now() + make_interval(mins => ${lockMinutes}::int) END
     WHERE id = ${userId} AND (locked_until IS NULL OR locked_until <= now())
    RETURNING locked_until IS NOT NULL AS locked`;
  return row?.locked ?? false;
}

export async function resetFailedLogins(userId: string): Promise<void> {
  await db.user.updateMany({
    where: { id: userId, OR: [{ failedLoginCount: { gt: 0 } }, { lockedUntil: { not: null } }] },
    data: { failedLoginCount: 0, lockedUntil: null },
  });
}

export async function updateLocale(userId: string, locale: "ar" | "en"): Promise<void> {
  await db.user.updateMany({ where: { id: userId }, data: { locale } });
}
