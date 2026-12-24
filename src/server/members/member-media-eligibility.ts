import type { Media, Prisma, PrismaClient, User } from "@/generated/prisma/client";
import type { MediaPurpose } from "@/domain/constants/media";
import {
  consentHoldError,
  notFoundOrNoAccessError,
  sourceNotReadyError,
  validationFailedError,
} from "@/server/http/api-errors";
import { requireActiveFamilyMembership, type DbClient } from "@/server/families/family-access";
import { requireProfileEditPermission } from "./member-access";

export type ProfileMediaEligibility = Pick<
  Media,
  "id" | "familyId" | "type" | "purpose" | "status" | "visibility" | "consentHold"
>;

const FAMILY_PROFILE_MEDIA_PURPOSES: ReadonlySet<string> = new Set([
  "profile_portrait",
  "profile_card_image",
]);

function isProfileMediaPurpose(purpose: string): boolean {
  return FAMILY_PROFILE_MEDIA_PURPOSES.has(purpose);
}

/**
 * Accepts any ready, Family-wide member-profile image for portrait/cardImage
 * slots, including files uploaded for another Family member or the other
 * profile slot (ADR-0034 bounded reuse). Consent hold, hidden, and non-profile
 * media stay ineligible; profile-edit permission is checked by the caller.
 */
export async function assertProfileMediaEligible(params: {
  db: DbClient;
  familyId: string;
  mediaId: string;
}): Promise<ProfileMediaEligibility> {
  const { db, familyId, mediaId } = params;
  const media = await db.media.findUnique({
    where: { id: mediaId },
    select: {
      id: true,
      familyId: true,
      type: true,
      purpose: true,
      status: true,
      visibility: true,
      consentHold: true,
      upload: { select: { contextType: true, purpose: true } },
    },
  });
  if (!media || media.familyId !== familyId || media.visibility === "hidden") {
    throw notFoundOrNoAccessError();
  }
  if (media.type !== "image" || !isProfileMediaPurpose(media.purpose)) {
    throw validationFailedError([{ field: "mediaId", code: "INVALID_MEDIA_PURPOSE" }]);
  }
  if (media.consentHold) throw consentHoldError();
  if (media.status !== "ready") throw sourceNotReadyError();
  if (
    media.upload &&
    (media.upload.contextType !== "member" || !isProfileMediaPurpose(media.upload.purpose))
  ) {
    throw validationFailedError([{ field: "mediaId", code: "INVALID_MEDIA_CONTEXT" }]);
  }
  return media;
}

export async function authorizeMemberMediaUploadContext(params: {
  db: PrismaClient | Prisma.TransactionClient;
  actor: User;
  familyId: string;
  contextType: "board" | "memory_draft" | "member" | "capsule";
  contextId: string;
  purpose: MediaPurpose;
}): Promise<void> {
  const { db, actor, familyId, contextType, contextId } = params;
  if (contextType !== "member") return;
  await requireActiveFamilyMembership(db, actor, familyId);
  const member = await db.member.findFirst({
    where: { id: contextId, familyId, deletedAt: null },
  });
  if (!member) throw notFoundOrNoAccessError();
  await requireProfileEditPermission({ db, actor, familyId, member });
}
