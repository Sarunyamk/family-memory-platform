import type { PrismaClient, User } from "@/generated/prisma/client";
import {
  MEMBER_AUDIT_ACTIONS,
  MEMBER_IMAGE_KINDS,
  MEMBER_IMAGE_REFERENCE_BY_KIND,
  type MemberImageKind,
} from "@/domain/constants/members";
import type { MemberMediaUploadInput } from "@/domain/schemas/member";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { notFoundOrNoAccessError, validationFailedError } from "@/server/http/api-errors";
import { requireProfileEditPermission } from "./member-access";
import {
  assertProfileMediaEligible,
  authorizeMemberMediaUploadContext,
} from "./member-media-eligibility";
import { loadMemberProfileView } from "./member-projection";
import { profileRevisionConflictError } from "./members";
import {
  initiateMediaUpload,
  type MediaUploadAuthorizationView,
} from "@/server/media/media-uploads";
import type { MediaObjectStorage } from "@/server/media/media-object-storage";

export type MemberImageMutationResult = {
  memberId: string;
  imageKind: MemberImageKind;
  mediaId: string | null;
  profileRevision: number;
};

export function parseMemberImageKind(value: string): MemberImageKind {
  const parsed = MEMBER_IMAGE_KINDS.find((kind) => kind === value);
  if (!parsed) {
    throw validationFailedError([{ field: "imageKind", code: "INVALID_VALUE" }]);
  }
  return parsed;
}

function imageColumn(kind: MemberImageKind): "portraitMediaId" | "cardImageMediaId" {
  return kind === "portrait" ? "portraitMediaId" : "cardImageMediaId";
}

export async function setMemberImage(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
  kind: MemberImageKind;
  mediaId: string;
  expectedProfileRevision: number;
  requestId: string;
}): Promise<MemberImageMutationResult> {
  const { db, actor, familyId, memberId, kind, mediaId, expectedProfileRevision, requestId } =
    params;
  if (!isUuid(familyId) || !isUuid(memberId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `member-profile:${memberId}`);
    const member = await tx.member.findFirst({
      where: { id: memberId, familyId, deletedAt: null },
    });
    if (!member) throw notFoundOrNoAccessError();
    const permission = await requireProfileEditPermission({
      db: tx,
      actor,
      familyId,
      member,
    });
    if (member.profileRevision !== expectedProfileRevision) {
      const latest = await loadMemberProfileView({ db: tx, familyId, member });
      throw profileRevisionConflictError(latest);
    }

    const media = await assertProfileMediaEligible({ db: tx, familyId, memberId, mediaId, kind });
    const reference = MEMBER_IMAGE_REFERENCE_BY_KIND[kind];
    const updated = await tx.member.update({
      where: { id: member.id },
      data: {
        [imageColumn(kind)]: media.id,
        profileRevision: { increment: 1 },
      },
    });
    await tx.mediaReference.deleteMany({
      where: {
        ownerType: reference.ownerType,
        ownerId: member.id,
        slotKey: reference.slotKey,
      },
    });
    await tx.mediaReference.create({
      data: {
        mediaId: media.id,
        ownerType: reference.ownerType,
        ownerId: member.id,
        slotKey: reference.slotKey,
      },
    });
    await writeAuditEvent(tx, {
      action: MEMBER_AUDIT_ACTIONS.profileUpdate,
      actorUserId: actor.id,
      actorRoleSummary: `profile_${permission.role}`,
      familyId,
      targetType: "member",
      targetId: member.id,
      outcome: "success",
      requestId,
      changeSummary: {
        fields: [imageColumn(kind)],
        profileRevisionBefore: member.profileRevision,
        profileRevisionAfter: updated.profileRevision,
      },
    });
    return {
      memberId: member.id,
      imageKind: kind,
      mediaId: media.id,
      profileRevision: updated.profileRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function clearMemberImage(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
  kind: MemberImageKind;
  expectedProfileRevision: number;
  requestId: string;
}): Promise<MemberImageMutationResult> {
  const { db, actor, familyId, memberId, kind, expectedProfileRevision, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memberId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `member-profile:${memberId}`);
    const member = await tx.member.findFirst({
      where: { id: memberId, familyId, deletedAt: null },
    });
    if (!member) throw notFoundOrNoAccessError();
    const permission = await requireProfileEditPermission({
      db: tx,
      actor,
      familyId,
      member,
    });
    if (member.profileRevision !== expectedProfileRevision) {
      const latest = await loadMemberProfileView({ db: tx, familyId, member });
      throw profileRevisionConflictError(latest);
    }

    const reference = MEMBER_IMAGE_REFERENCE_BY_KIND[kind];
    const column = imageColumn(kind);
    const currentMediaId = member[column];
    if (!currentMediaId) {
      return {
        memberId: member.id,
        imageKind: kind,
        mediaId: null,
        profileRevision: member.profileRevision,
      };
    }
    const updated = await tx.member.update({
      where: { id: member.id },
      data: {
        [column]: null,
        profileRevision: { increment: 1 },
      },
    });
    await tx.mediaReference.deleteMany({
      where: {
        ownerType: reference.ownerType,
        ownerId: member.id,
        slotKey: reference.slotKey,
      },
    });
    await writeAuditEvent(tx, {
      action: MEMBER_AUDIT_ACTIONS.profileUpdate,
      actorUserId: actor.id,
      actorRoleSummary: `profile_${permission.role}`,
      familyId,
      targetType: "member",
      targetId: member.id,
      outcome: "success",
      requestId,
      changeSummary: {
        fields: [column],
        profileRevisionBefore: member.profileRevision,
        profileRevisionAfter: updated.profileRevision,
      },
    });
    return {
      memberId: member.id,
      imageKind: kind,
      mediaId: null,
      profileRevision: updated.profileRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function assertMemberImageReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
}): Promise<void> {
  const { db, actor, familyId, memberId } = params;
  if (!isUuid(memberId)) throw notFoundOrNoAccessError();
  const member = await db.member.findFirst({
    where: { id: memberId, familyId, deletedAt: null },
  });
  if (!member) throw notFoundOrNoAccessError();
  await requireProfileEditPermission({ db, actor, familyId, member });
}

export async function assertMemberMediaUploadReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
}): Promise<void> {
  await assertMemberImageReplayAccess(params);
}

export async function initiateMemberProfileMediaUpload(params: {
  db: PrismaClient;
  storage: MediaObjectStorage;
  actor: User;
  familyId: string;
  memberId: string;
  input: MemberMediaUploadInput;
  requestId: string;
}): Promise<MediaUploadAuthorizationView> {
  const { db, storage, actor, familyId, memberId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memberId)) throw notFoundOrNoAccessError();
  const member = await db.member.findFirst({
    where: { id: memberId, familyId, deletedAt: null },
  });
  if (!member) throw notFoundOrNoAccessError();
  await requireProfileEditPermission({ db, actor, familyId, member });
  return initiateMediaUpload({
    db,
    storage,
    actor,
    familyId,
    input: {
      contextType: "member",
      contextId: memberId,
      purpose: input.purpose,
      ...(input.declaredByteSize === undefined ? {} : { declaredByteSize: input.declaredByteSize }),
      ...(input.declaredMimeType === undefined ? {} : { declaredMimeType: input.declaredMimeType }),
      ...(input.consentAttestation === undefined
        ? {}
        : { consentAttestation: input.consentAttestation }),
      ...(input.aiGenerated === undefined ? {} : { aiGenerated: input.aiGenerated }),
      ...(input.sourceMetadata === undefined ? {} : { sourceMetadata: input.sourceMetadata }),
    },
    requestId,
    authorizeContext: authorizeMemberMediaUploadContext,
  });
}
