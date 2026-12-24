import type { Family, Membership, Prisma, PrismaClient, User } from "@/generated/prisma/client";
import { isUuid } from "@/lib/validation/is-uuid";
import { forbiddenError, notFoundOrNoAccessError } from "@/server/http/api-errors";

export type DbClient = PrismaClient | Prisma.TransactionClient;

export function isPlatformSuperAdmin(actor: Pick<User, "status" | "platformRole">): boolean {
  return actor.status === "active" && actor.platformRole === "platform_super_admin";
}

export async function loadFamilyOrThrow(db: DbClient, familyId: string): Promise<Family> {
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  const family = await db.family.findUnique({ where: { id: familyId } });
  if (!family) throw notFoundOrNoAccessError();
  return family;
}

export async function requireFamilyMemberOrSuperAdmin(
  db: DbClient,
  actor: User,
  familyId: string,
): Promise<{ family: Family; membership: Membership | null; isSuperAdmin: boolean }> {
  if (actor.status !== "active") throw forbiddenError();
  // Re-read the actor so authority revoked while waiting on a transaction lock
  // is not honored from a stale session snapshot.
  const freshActor = await db.user.findUnique({
    where: { id: actor.id },
    select: { id: true, status: true, platformRole: true },
  });
  if (!freshActor || freshActor.status !== "active") throw forbiddenError();
  const family = await loadFamilyOrThrow(db, familyId);
  const isSuperAdmin = isPlatformSuperAdmin(freshActor);
  const membership = await db.membership.findUnique({
    where: { familyId_userId: { familyId, userId: actor.id } },
  });
  if (!membership && !isSuperAdmin) throw notFoundOrNoAccessError();
  return { family, membership, isSuperAdmin };
}

/**
 * Requires an Active actor with a current membership in the Family. Unlike
 * administrative helpers, platform Super Admin does not bypass content/media
 * or quota participation privacy here.
 */
export async function requireActiveFamilyMembership(
  db: DbClient,
  actor: User,
  familyId: string,
): Promise<{ family: Family; membership: Membership; actor: User }> {
  if (actor.status !== "active" || !isUuid(familyId)) throw notFoundOrNoAccessError();
  const freshActor = await db.user.findUnique({ where: { id: actor.id } });
  if (!freshActor || freshActor.status !== "active") throw forbiddenError();
  const family = await db.family.findUnique({ where: { id: familyId } });
  if (!family) throw notFoundOrNoAccessError();
  const membership = await db.membership.findUnique({
    where: { familyId_userId: { familyId, userId: freshActor.id } },
  });
  if (!membership) throw notFoundOrNoAccessError();
  return { family, membership, actor: freshActor };
}

export async function requireFamilyManager(
  db: DbClient,
  actor: User,
  familyId: string,
): Promise<{ family: Family; membership: Membership | null; isSuperAdmin: boolean }> {
  const context = await requireFamilyMemberOrSuperAdmin(db, actor, familyId);
  if (context.isSuperAdmin) return context;
  if (!context.membership) throw notFoundOrNoAccessError();
  if (!context.membership.roles.includes("family_owner")) throw forbiddenError();
  return context;
}

export async function userIsActivated(
  db: DbClient,
  userId: string,
): Promise<{ user: User | null; activated: boolean }> {
  const user = await db.user.findUnique({
    where: { id: userId },
    include: {
      accounts: {
        where: { providerId: "credential" },
        select: { password: true },
      },
    },
  });
  if (!user) return { user: null, activated: false };
  const activated = user.accounts.some((account) => Boolean(account.password));
  return { user, activated };
}
