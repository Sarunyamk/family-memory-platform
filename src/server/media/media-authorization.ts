import type { Family, Membership, PrismaClient, User } from "@/generated/prisma/client";
import { isUuid } from "@/lib/validation/is-uuid";
import { forbiddenError, notFoundOrNoAccessError } from "@/server/http/api-errors";

export type DbClient = PrismaClient;

/**
 * Content/media operations require an active account and a current membership
 * in the Family. Unlike administrative helpers, platform Super Admin does not
 * bypass content privacy here.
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

/**
 * Re-checks current membership/ownership before replaying a stored media
 * upload idempotency result. Ready media must still be visible and not under
 * consent hold so hidden/deleted metadata is never replayed.
 */
export async function assertMediaUploadReplayAccess(params: {
  db: DbClient;
  actor: User;
  familyId: string;
  uploadId: string;
  requireReadyMedia?: boolean;
}): Promise<void> {
  const { db, actor, familyId, uploadId, requireReadyMedia = false } = params;
  if (!isUuid(familyId) || !isUuid(uploadId)) throw notFoundOrNoAccessError();
  const context = await requireActiveFamilyMembership(db, actor, familyId);
  const upload = await db.mediaUpload.findFirst({
    where: { id: uploadId, familyId },
  });
  if (!upload || upload.uploaderId !== context.actor.id) throw notFoundOrNoAccessError();
  if (!requireReadyMedia) return;
  if (!upload.mediaId) throw notFoundOrNoAccessError();
  const media = await db.media.findUnique({ where: { id: upload.mediaId } });
  if (
    !media ||
    media.familyId !== familyId ||
    media.status !== "ready" ||
    media.visibility !== "visible" ||
    media.consentHold
  ) {
    throw notFoundOrNoAccessError();
  }
}
