import type { User } from "@/generated/prisma/client";
import { isPlatformSuperAdmin, type DbClient } from "@/server/families/family-access";
import { forbiddenError } from "@/server/http/api-errors";

/** Re-reads platform role/status under the current transaction before storage admin writes. */
export async function requireFreshPlatformSuperAdmin(db: DbClient, actor: User): Promise<void> {
  const fresh = await db.user.findUnique({
    where: { id: actor.id },
    select: { status: true, platformRole: true },
  });
  if (!fresh || !isPlatformSuperAdmin({ status: fresh.status, platformRole: fresh.platformRole })) {
    throw forbiddenError();
  }
}
