import type { Media, Prisma, PrismaClient, User } from "@/generated/prisma/client";
import { MEMBER_IMAGE_PURPOSE_BY_KIND, type MemberImageKind } from "@/domain/constants/members";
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

export async function assertProfileMediaEligible(params: {
  db: DbClient;
  familyId: string;
  memberId?: string | null;
  mediaId: string;
  kind: MemberImageKind;
}): Promise<ProfileMediaEligibility> {
  const { db, familyId, memberId, mediaId, kind } = params;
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
      upload: { select: { contextType: true, contextId: true } },
    },
  });
  if (!media || media.familyId !== familyId || media.visibility === "hidden") {
    throw notFoundOrNoAccessError();
  }
  const expectedPurpose = MEMBER_IMAGE_PURPOSE_BY_KIND[kind];
  if (media.type !== "image" || media.purpose !== expectedPurpose) {
    throw validationFailedError([{ field: "mediaId", code: "INVALID_MEDIA_PURPOSE" }]);
  }
  if (media.consentHold) throw consentHoldError();
  if (media.status !== "ready") throw sourceNotReadyError();
  if (memberId && media.upload) {
    if (media.upload.contextType !== "member" || media.upload.contextId !== memberId) {
      throw validationFailedError([{ field: "mediaId", code: "INVALID_MEDIA_CONTEXT" }]);
    }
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
