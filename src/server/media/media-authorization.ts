import type { PrismaClient, User } from "@/generated/prisma/client";
import { isUuid } from "@/lib/validation/is-uuid";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { requireActiveFamilyMembership } from "@/server/families/family-access";

export { requireActiveFamilyMembership };

/**
 * Re-checks current membership/ownership before replaying a stored media
 * upload idempotency result. Ready media must still be visible and not under
 * consent hold so hidden/deleted metadata is never replayed.
 */
export async function assertMediaUploadReplayAccess(params: {
  db: PrismaClient;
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
