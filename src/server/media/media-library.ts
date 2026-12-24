import {
  Prisma,
  type Media,
  type MediaType,
  type MediaUploadContextType,
  type Membership,
  type PrismaClient,
  type User,
} from "@/generated/prisma/client";
import { API_ERROR_CODES, API_ERROR_MESSAGES } from "@/domain/constants/api-errors";
import {
  MEDIA_AUDIT_ACTIONS,
  MEDIA_LIBRARY_POLICY,
  type MediaPurpose,
} from "@/domain/constants/media";
import type {
  ListMediaLibraryQuery,
  MediaVisibilityImpactInput,
  UpdateMediaSourceMetadataInput,
} from "@/domain/schemas/media";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import type { DbClient } from "@/server/families/family-access";
import { requireActiveFamilyMembership } from "@/server/families/family-access";
import { ApiError } from "@/server/http/api-error";
import {
  consentHoldError,
  forbiddenError,
  notFoundOrNoAccessError,
  sourceNotReadyError,
  stateConflictError,
  validationFailedError,
} from "@/server/http/api-errors";
import {
  decodeTimeIdCursor,
  encodeTimeIdCursor,
  type TimeIdCursor,
} from "@/server/http/time-id-cursor";

const LIBRARY_UPLOAD_INCLUDE = {
  upload: { select: { contextType: true, purpose: true } },
} satisfies Prisma.MediaInclude;

type MediaWithUpload = Prisma.MediaGetPayload<{ include: typeof LIBRARY_UPLOAD_INCLUDE }>;

export type MediaSourceMetadataView = {
  name: string | null;
  photoDate: string | null;
  tagMemberIds: string[];
};

export type MediaLibraryItemView = {
  mediaId: string;
  type: "image" | "video";
  mimeType: string;
  width: number | null;
  height: number | null;
  purpose: MediaPurpose;
  visibility: "visible" | "hidden";
  hiddenAt: string | null;
  consentHold: boolean;
  revision: number;
  sourceMetadata: MediaSourceMetadataView;
  uploadedByMe: boolean;
  canEditMetadata: boolean;
  canManageVisibility: boolean;
  createdAt: string;
  updatedAt: string;
};

export type MediaLibraryDetailView = MediaLibraryItemView & {
  impact: {
    visibleReferenceCount: number;
  };
};

export type MediaLibraryListResult = {
  items: MediaLibraryItemView[];
  pageInfo: {
    nextCursor: string | null;
    hasMore: boolean;
  };
};

const FAMILY_VISIBLE_CONTEXT_TYPES: MediaUploadContextType[] = [
  ...MEDIA_LIBRARY_POLICY.familyVisibleContextTypes,
];
const FAMILY_VISIBLE_PURPOSES: MediaPurpose[] = [...MEDIA_LIBRARY_POLICY.familyVisiblePurposes];
const FAMILY_VISIBLE_TYPES: MediaType[] = [...MEDIA_LIBRARY_POLICY.familyVisibleTypes];

function mediaRevisionConflictError(latest: MediaLibraryDetailView): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.revisionConflict,
    message: API_ERROR_MESSAGES.revisionConflict,
    details: { latest },
  });
}

function isFamilyOwner(membership: Pick<Membership, "roles">): boolean {
  return membership.roles.includes("family_owner");
}

function canManageMedia(params: {
  actorId: string;
  membership: Pick<Membership, "roles">;
  media: Pick<Media, "uploaderId">;
}): boolean {
  return params.media.uploaderId === params.actorId || isFamilyOwner(params.membership);
}

function managerRoleSummary(params: {
  actorId: string;
  membership: Pick<Membership, "roles">;
  media: Pick<Media, "uploaderId">;
}): string {
  if (params.media.uploaderId === params.actorId) return "media_uploader";
  return isFamilyOwner(params.membership) ? "family_owner" : "viewer";
}

function isFamilyLibraryMedia(media: MediaWithUpload): boolean {
  if (!media.upload) return false;
  const purposeAllowed = (FAMILY_VISIBLE_PURPOSES as readonly string[]).includes(media.purpose);
  const uploadPurposeAllowed = (FAMILY_VISIBLE_PURPOSES as readonly string[]).includes(
    media.upload.purpose,
  );
  const uploadContextAllowed = (
    MEDIA_LIBRARY_POLICY.familyVisibleContextTypes as readonly string[]
  ).includes(media.upload.contextType);
  return (
    purposeAllowed &&
    uploadPurposeAllowed &&
    uploadContextAllowed &&
    (FAMILY_VISIBLE_TYPES as readonly string[]).includes(media.type)
  );
}

function isVisibleLibraryMedia(media: MediaWithUpload): boolean {
  return (
    media.status === "ready" &&
    media.visibility === "visible" &&
    !media.consentHold &&
    isFamilyLibraryMedia(media)
  );
}

export function parseMediaSourceMetadata(raw: unknown): MediaSourceMetadataView {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { name: null, photoDate: null, tagMemberIds: [] };
  }
  const record = raw as Record<string, unknown>;
  const name =
    typeof record.name === "string" && record.name.trim().length > 0 ? record.name.trim() : null;
  const photoDate =
    typeof record.photoDate === "string" && record.photoDate.trim().length > 0
      ? record.photoDate.trim()
      : null;
  const rawTags = Array.isArray(record.tagMemberIds) ? record.tagMemberIds : [];
  const tagMemberIds = [
    ...new Set(rawTags.filter((value): value is string => typeof value === "string")),
  ];
  return { name, photoDate, tagMemberIds };
}

function toItemView(params: {
  media: MediaWithUpload;
  actorId: string;
  membership: Pick<Membership, "roles">;
}): MediaLibraryItemView {
  const { media, actorId, membership } = params;
  const manager = canManageMedia({ actorId, membership, media });
  return {
    mediaId: media.id,
    type: media.type,
    mimeType: media.mimeType,
    width: media.width,
    height: media.height,
    purpose: media.purpose,
    visibility: media.visibility,
    hiddenAt: media.hiddenAt ? media.hiddenAt.toISOString() : null,
    consentHold: media.consentHold,
    revision: media.revision,
    sourceMetadata: parseMediaSourceMetadata(media.sourceMetadata),
    uploadedByMe: media.uploaderId === actorId,
    canEditMetadata: manager && !media.consentHold,
    canManageVisibility: manager && media.status === "ready",
    createdAt: media.createdAt.toISOString(),
    updatedAt: media.updatedAt.toISOString(),
  };
}

async function countVisibleReferences(
  db: DbClient,
  familyId: string,
  mediaId: string,
): Promise<number> {
  const references = await db.mediaReference.findMany({
    where: {
      mediaId,
      ownerType: { in: ["member_portrait", "member_card_image"] },
    },
    select: { ownerId: true },
  });
  const ownerIds = [...new Set(references.map((reference) => reference.ownerId))];
  if (ownerIds.length === 0) return 0;
  const visibleMembers = await db.member.findMany({
    where: { id: { in: ownerIds }, familyId, deletedAt: null },
    select: { id: true },
  });
  const visibleIds = new Set(visibleMembers.map((member) => member.id));
  return references.filter((reference) => visibleIds.has(reference.ownerId)).length;
}

async function buildDetailView(params: {
  db: DbClient;
  familyId: string;
  media: MediaWithUpload;
  actorId: string;
  membership: Pick<Membership, "roles">;
}): Promise<MediaLibraryDetailView> {
  const { db, familyId, media, actorId, membership } = params;
  const item = toItemView({ media, actorId, membership });
  const visibleReferenceCount = await countVisibleReferences(db, familyId, media.id);
  return { ...item, impact: { visibleReferenceCount } };
}

async function loadLibraryMediaById(
  db: DbClient,
  familyId: string,
  mediaId: string,
): Promise<MediaWithUpload | null> {
  const media = await db.media.findFirst({
    where: { id: mediaId, familyId },
    include: LIBRARY_UPLOAD_INCLUDE,
  });
  if (!media || !isFamilyLibraryMedia(media)) return null;
  return media;
}

function isAfterCursor(media: Pick<Media, "createdAt" | "id">, cursor: TimeIdCursor): boolean {
  const createdAtMs = media.createdAt.getTime();
  const cursorMs = cursor.createdAt.getTime();
  if (createdAtMs < cursorMs) return true;
  if (createdAtMs > cursorMs) return false;
  return media.id < cursor.id;
}

function matchesLibrarySearch(media: MediaWithUpload, needle: string): boolean {
  if (needle.length === 0) return true;
  const metadata = parseMediaSourceMetadata(media.sourceMetadata);
  return [metadata.name, metadata.photoDate].some(
    (value) => value !== null && value.toLowerCase().includes(needle),
  );
}

function libraryBaseWhere(familyId: string): Prisma.MediaWhereInput {
  return {
    familyId,
    status: "ready",
    type: { in: FAMILY_VISIBLE_TYPES },
    purpose: { in: FAMILY_VISIBLE_PURPOSES },
    upload: {
      is: {
        contextType: { in: FAMILY_VISIBLE_CONTEXT_TYPES },
        purpose: { in: FAMILY_VISIBLE_PURPOSES },
      },
    },
  };
}

/**
 * Lists only currently visible Family-wide media in the library. The hidden
 * filter is restricted to media the caller may manage (uploader or Family
 * Owner); media outside those scopes never appears and yields no preview.
 */
export async function listFamilyMedia(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  query: ListMediaLibraryQuery;
}): Promise<MediaLibraryListResult> {
  const { db, actor, familyId, query } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const statusFilter = query.status ?? "visible";
  const limit = query.limit ?? MEDIA_LIBRARY_POLICY.defaultPageSize;
  const needle = query.query?.trim().toLowerCase() ?? "";
  const cursorScope = `media-library:${access.actor.id}:${familyId}:${statusFilter}:${needle || "*"}`;
  const cursor = query.cursor ? decodeTimeIdCursor(cursorScope, query.cursor) : null;

  const where: Prisma.MediaWhereInput = {
    ...libraryBaseWhere(familyId),
    visibility: statusFilter,
    ...(statusFilter === "visible" ? { consentHold: false } : {}),
    ...(statusFilter === "hidden" && !isFamilyOwner(access.membership)
      ? { uploaderId: access.actor.id }
      : {}),
  };

  const rows = await db.media.findMany({
    where,
    include: LIBRARY_UPLOAD_INCLUDE,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  const filtered = rows.filter((media) => matchesLibrarySearch(media, needle));

  let start = 0;
  if (cursor) {
    const index = filtered.findIndex((media) => media.id === cursor.id);
    start = index >= 0 ? index + 1 : filtered.findIndex((media) => isAfterCursor(media, cursor));
    if (start < 0) start = filtered.length;
  }
  const page = filtered.slice(start, start + limit);
  const hasMore = start + limit < filtered.length;
  const last = page.at(-1);
  const nextCursor =
    hasMore && last
      ? encodeTimeIdCursor(cursorScope, { createdAt: last.createdAt, id: last.id })
      : null;

  return {
    items: page.map((media) =>
      toItemView({ media, actorId: access.actor.id, membership: access.membership }),
    ),
    pageInfo: { nextCursor, hasMore },
  };
}

export async function getFamilyMediaDetail(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  mediaId: string;
}): Promise<MediaLibraryDetailView> {
  const { db, actor, familyId, mediaId } = params;
  if (!isUuid(familyId) || !isUuid(mediaId)) throw notFoundOrNoAccessError();
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const media = await loadLibraryMediaById(db, familyId, mediaId);
  if (!media) throw notFoundOrNoAccessError();
  const manager = canManageMedia({
    actorId: access.actor.id,
    membership: access.membership,
    media,
  });
  if (!manager && !isVisibleLibraryMedia(media)) throw notFoundOrNoAccessError();
  return buildDetailView({
    db,
    familyId,
    media,
    actorId: access.actor.id,
    membership: access.membership,
  });
}

async function loadManageableMedia(
  db: DbClient,
  access: { actor: User; membership: Membership },
  familyId: string,
  mediaId: string,
): Promise<MediaWithUpload> {
  const media = await loadLibraryMediaById(db, familyId, mediaId);
  if (!media) throw notFoundOrNoAccessError();
  const manager = canManageMedia({
    actorId: access.actor.id,
    membership: access.membership,
    media,
  });
  if (!manager) {
    if (isVisibleLibraryMedia(media)) throw forbiddenError();
    throw notFoundOrNoAccessError();
  }
  return media;
}

function metadataToJson(
  metadata: MediaSourceMetadataView,
): Prisma.InputJsonValue | typeof Prisma.JsonNull {
  const payload: Record<string, Prisma.InputJsonValue> = {};
  if (metadata.name) payload.name = metadata.name;
  if (metadata.photoDate) payload.photoDate = metadata.photoDate;
  if (metadata.tagMemberIds.length > 0) payload.tagMemberIds = metadata.tagMemberIds;
  return Object.keys(payload).length > 0 ? payload : Prisma.JsonNull;
}

/**
 * Updates optional source metadata only. It never changes audience, consent,
 * owner, Profile/Memories content, or Event Date; expectedMediaRevision guards
 * against silent overwrite and validation runs again inside the transaction.
 */
export async function updateFamilyMediaSourceMetadata(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  mediaId: string;
  input: UpdateMediaSourceMetadataInput;
  requestId: string;
}): Promise<MediaLibraryDetailView> {
  const { db, actor, familyId, mediaId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(mediaId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    const access = await requireActiveFamilyMembership(tx, actor, familyId);
    await acquireTransactionAdvisoryLock(tx, `media:${mediaId}`);
    const media = await loadManageableMedia(tx, access, familyId, mediaId);
    if (media.consentHold) throw consentHoldError();
    if (media.revision !== input.expectedMediaRevision) {
      const latest = await buildDetailView({
        db: tx,
        familyId,
        media,
        actorId: access.actor.id,
        membership: access.membership,
      });
      throw mediaRevisionConflictError(latest);
    }

    if (
      input.tagMemberIds !== undefined &&
      input.tagMemberIds !== null &&
      input.tagMemberIds.length > 0
    ) {
      const memberCount = await tx.member.count({
        where: {
          id: { in: input.tagMemberIds },
          familyId,
          deletedAt: null,
        },
      });
      if (memberCount !== input.tagMemberIds.length) {
        throw validationFailedError(
          [{ field: "tagMemberIds", code: "INVALID_MEMBER" }],
          "รายชื่อสมาชิกที่แท็กไม่ถูกต้องหรือไม่ได้อยู่ในครอบครัวนี้",
        );
      }
    }

    const current = parseMediaSourceMetadata(media.sourceMetadata);
    const next: MediaSourceMetadataView = {
      name: input.name !== undefined ? input.name : current.name,
      photoDate: input.photoDate !== undefined ? input.photoDate : current.photoDate,
      tagMemberIds:
        input.tagMemberIds !== undefined ? (input.tagMemberIds ?? []) : current.tagMemberIds,
    };
    const updated = await tx.media.update({
      where: { id: media.id },
      data: {
        sourceMetadata: metadataToJson(next),
        revision: { increment: 1 },
      },
      include: LIBRARY_UPLOAD_INCLUDE,
    });
    const changedFields = [
      ...(input.name !== undefined ? ["name"] : []),
      ...(input.photoDate !== undefined ? ["photoDate"] : []),
      ...(input.tagMemberIds !== undefined ? ["tagMemberIds"] : []),
    ];
    await writeAuditEvent(tx, {
      action: MEDIA_AUDIT_ACTIONS.sourceMetadataUpdate,
      actorUserId: access.actor.id,
      actorRoleSummary: managerRoleSummary({
        actorId: access.actor.id,
        membership: access.membership,
        media,
      }),
      familyId,
      targetType: "media",
      targetId: media.id,
      outcome: "success",
      requestId,
      changeSummary: {
        fields: changedFields,
        revisionBefore: media.revision,
        revisionAfter: updated.revision,
      },
    });
    return buildDetailView({
      db: tx,
      familyId,
      media: updated,
      actorId: access.actor.id,
      membership: access.membership,
    });
  }, DB_TRANSACTION_OPTIONS);
}

async function changeMediaVisibility(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  mediaId: string;
  input: MediaVisibilityImpactInput;
  requestId: string;
  targetVisibility: "hidden" | "visible";
}): Promise<MediaLibraryDetailView> {
  const { db, actor, familyId, mediaId, input, requestId, targetVisibility } = params;
  if (!isUuid(familyId) || !isUuid(mediaId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    const access = await requireActiveFamilyMembership(tx, actor, familyId);
    await acquireTransactionAdvisoryLock(tx, `media:${mediaId}`);
    const media = await loadManageableMedia(tx, access, familyId, mediaId);
    if (media.revision !== input.expectedMediaRevision) {
      const latest = await buildDetailView({
        db: tx,
        familyId,
        media,
        actorId: access.actor.id,
        membership: access.membership,
      });
      throw mediaRevisionConflictError(latest);
    }
    if (media.status !== "ready") throw sourceNotReadyError();
    if (targetVisibility === "visible") {
      if (media.consentHold) throw consentHoldError();
      if (media.visibility === "visible") throw stateConflictError();
    } else if (media.visibility === "hidden") {
      throw stateConflictError();
    }

    const visibleReferenceCount = await countVisibleReferences(tx, familyId, media.id);
    const updated = await tx.media.update({
      where: { id: media.id },
      data:
        targetVisibility === "hidden"
          ? { visibility: "hidden", hiddenAt: new Date(), revision: { increment: 1 } }
          : { visibility: "visible", hiddenAt: null, revision: { increment: 1 } },
      include: LIBRARY_UPLOAD_INCLUDE,
    });
    await writeAuditEvent(tx, {
      action:
        targetVisibility === "hidden"
          ? MEDIA_AUDIT_ACTIONS.sourceHide
          : MEDIA_AUDIT_ACTIONS.sourceUnhide,
      actorUserId: access.actor.id,
      actorRoleSummary: managerRoleSummary({
        actorId: access.actor.id,
        membership: access.membership,
        media,
      }),
      familyId,
      targetType: "media",
      targetId: media.id,
      outcome: "success",
      requestId,
      changeSummary: {
        visibilityBefore: media.visibility,
        visibilityAfter: targetVisibility,
        revisionBefore: media.revision,
        revisionAfter: updated.revision,
        visibleReferenceCount,
      },
    });
    return buildDetailView({
      db: tx,
      familyId,
      media: updated,
      actorId: access.actor.id,
      membership: access.membership,
    });
  }, DB_TRANSACTION_OPTIONS);
}

export async function hideFamilyMedia(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  mediaId: string;
  input: MediaVisibilityImpactInput;
  requestId: string;
}): Promise<MediaLibraryDetailView> {
  return changeMediaVisibility({ ...params, targetVisibility: "hidden" });
}

export async function unhideFamilyMedia(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  mediaId: string;
  input: MediaVisibilityImpactInput;
  requestId: string;
}): Promise<MediaLibraryDetailView> {
  return changeMediaVisibility({ ...params, targetVisibility: "visible" });
}

/**
 * Re-checks current uploader/Family Owner authority before replaying a stored
 * idempotent media mutation result. Consent hold blocks metadata replay and
 * unhide replay; revoked managers get a generic not-found response.
 */
export async function assertMediaManagerReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  mediaId: string;
  mode: "edit" | "hide" | "unhide";
}): Promise<void> {
  const { db, actor, familyId, mediaId, mode } = params;
  if (!isUuid(familyId) || !isUuid(mediaId)) throw notFoundOrNoAccessError();
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const media = await loadLibraryMediaById(db, familyId, mediaId);
  if (!media) throw notFoundOrNoAccessError();
  const manager = canManageMedia({
    actorId: access.actor.id,
    membership: access.membership,
    media,
  });
  if (!manager) throw notFoundOrNoAccessError();
  if ((mode === "edit" || mode === "unhide") && media.consentHold) throw consentHoldError();
}

export type { Media };
