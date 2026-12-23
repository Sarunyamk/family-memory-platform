import type { User } from "@/generated/prisma/client";
import { isUuid } from "@/lib/validation/is-uuid";
import { forbiddenError, notFoundOrNoAccessError } from "@/server/http/api-errors";
import type { AuthorizationDb } from "./authorization-db";

export function assertSuperAdmin(actor: User): void {
  if (actor.status !== "active" || actor.platformRole !== "platform_super_admin") {
    throw forbiddenError();
  }
}

/**
 * Allows a Platform Super Admin or a Family Owner of the target Family.
 * Users without access to the Family receive the generic 404 response so the
 * Family's existence is not disclosed; non-owner members receive 403.
 */
export async function assertFamilyOwnerOrSuperAdmin(
  db: AuthorizationDb,
  actor: User,
  familyId: string,
): Promise<void> {
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();

  if (actor.status !== "active") throw forbiddenError();

  if (actor.platformRole === "platform_super_admin") {
    const family = await db.family.findUnique({ where: { id: familyId }, select: { id: true } });
    if (!family) throw notFoundOrNoAccessError();
    return;
  }

  const membership = await db.membership.findUnique({
    where: { familyId_userId: { familyId, userId: actor.id } },
    select: { roles: true },
  });
  if (!membership) throw notFoundOrNoAccessError();
  if (!membership.roles.includes("family_owner")) throw forbiddenError();
}
