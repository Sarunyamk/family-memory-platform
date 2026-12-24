import { randomUUID } from "node:crypto";
import {
  Prisma,
  type MediaUpload,
  type MediaUploadContextType,
  type PrismaClient,
  type User,
} from "@/generated/prisma/client";
import {
  MEDIA_AUDIT_ACTIONS,
  MEDIA_LIMITS,
  MEDIA_TYPES_BY_PURPOSE,
  MEDIA_UPLOAD_POLICY,
  isPurposeAllowedForContext,
  type MediaPurpose,
} from "@/domain/constants/media";
import type { InitiateMediaUploadInput } from "@/domain/schemas/media";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { ApiError } from "@/server/http/api-error";
import {
  inputTooLargeError,
  notFoundOrNoAccessError,
  serviceUnavailableError,
  sourceNotReadyError,
  stateConflictError,
  unsupportedMediaTypeError,
  validationFailedError,
} from "@/server/http/api-errors";
import {
  MediaStorageError,
  MediaStorageObjectNotFoundError,
  MediaStorageObjectTooLargeError,
  type MediaObjectStorage,
} from "./media-object-storage";
import { requireActiveFamilyMembership } from "./media-authorization";
import { processMediaBuffer, type ProcessedMedia } from "./media-media-processor";
import { createMediaStoredObjectKey, createMediaTempObjectKey } from "./media-storage-keys";

export type MediaUploadLimitsView = {
  maxInputBytes: number;
  imageInputMaxBytes: number;
  videoInputMaxBytes: number;
  videoMaxDurationSeconds: number;
  imagePrimaryMaxDimension: number;
  imagePrimaryMaxBytes: number;
};

export type MediaUploadAuthorizationView = {
  uploadId: string;
  status: "uploading";
  purpose: MediaPurpose;
  uploadAuthorization: {
    url: string;
    method: "PUT";
    headers: Record<string, string>;
    expiresAt: string;
  };
  limits: MediaUploadLimitsView;
};

export type MediaUploadStatusView = {
  uploadId: string;
  familyId: string;
  contextType: MediaUploadContextType;
  contextId: string;
  purpose: MediaPurpose;
  status: MediaUpload["status"];
  mediaId: string | null;
  errorCode: string | null;
  declaredByteSize: number | null;
  declaredMimeType: string | null;
  consentAttestation: boolean;
  aiGenerated: boolean;
  sourceMetadata: unknown;
  expiresAt: string;
  completedAt: string | null;
  failedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CompleteMediaUploadResult = {
  mediaId: string;
  status: "ready";
  type: "image" | "video";
  purpose: MediaPurpose;
  mimeType: string;
  width: number;
  height: number;
  durationSeconds: number | null;
  bytes: number;
  variants: Array<{
    kind: "primary" | "thumbnail" | "preview" | "poster";
    mimeType: string;
    width: number | null;
    height: number | null;
    bytes: number;
  }>;
};

export type MediaUploadContextAuthorizer = (params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  contextType: MediaUpload["contextType"];
  contextId: string;
  purpose: MediaPurpose;
}) => Promise<void>;

function limitsForPurpose(purpose: MediaPurpose): MediaUploadLimitsView {
  const allowsVideo = (MEDIA_TYPES_BY_PURPOSE[purpose] as readonly string[]).includes("video");
  return {
    maxInputBytes: allowsVideo ? MEDIA_LIMITS.videoInputMaxBytes : MEDIA_LIMITS.imageInputMaxBytes,
    imageInputMaxBytes: MEDIA_LIMITS.imageInputMaxBytes,
    videoInputMaxBytes: MEDIA_LIMITS.videoInputMaxBytes,
    videoMaxDurationSeconds: MEDIA_LIMITS.videoMaxDurationSeconds,
    imagePrimaryMaxDimension: MEDIA_LIMITS.imagePrimaryMaxDimension,
    imagePrimaryMaxBytes: MEDIA_LIMITS.imagePrimaryMaxBytes,
  };
}

function isForbiddenDeclaredMimeType(mimeType: string | undefined): boolean {
  if (!mimeType) return false;
  const normalized = mimeType.split(";")[0]?.trim().toLowerCase() ?? "";
  return new Set([
    "image/svg+xml",
    "text/html",
    "application/xhtml+xml",
    "text/javascript",
    "application/javascript",
    "application/x-msdownload",
    "application/x-executable",
    "application/x-sh",
    "application/x-httpd-php",
  ]).has(normalized);
}

function iso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

function actorRoleSummary(actor: User, roles?: readonly string[]): string {
  return actor.platformRole ?? roles?.[0] ?? "user";
}

async function signUploadAuthorization(params: {
  storage: MediaObjectStorage;
  key: string;
  now: Date;
}): Promise<MediaUploadAuthorizationView["uploadAuthorization"]> {
  try {
    const upload = await params.storage.createPresignedUploadUrl({
      key: params.key,
      expiresInSeconds: MEDIA_UPLOAD_POLICY.uploadUrlTtlSeconds,
      now: params.now,
    });
    return {
      url: upload.url,
      method: upload.method,
      headers: upload.headers,
      expiresAt: upload.expiresAt.toISOString(),
    };
  } catch {
    throw serviceUnavailableError();
  }
}

/**
 * Initiates a context-bound upload record and returns a short-lived presigned
 * PUT URL. No Media row is created and no raw object becomes library content;
 * context/ownership checks beyond current Family membership are supplied by
 * the owning module through authorizeContext until those modules exist.
 */
export async function initiateMediaUpload(params: {
  db: PrismaClient;
  storage: MediaObjectStorage;
  actor: User;
  familyId: string;
  input: InitiateMediaUploadInput;
  requestId: string;
  authorizeContext?: MediaUploadContextAuthorizer;
  now?: Date;
}): Promise<MediaUploadAuthorizationView> {
  const { db, storage, actor, familyId, input, requestId, authorizeContext } = params;
  const now = params.now ?? new Date();
  const context = await requireActiveFamilyMembership(db, actor, familyId);
  if (!isPurposeAllowedForContext(input.contextType, input.purpose)) {
    throw validationFailedError([{ field: "purpose", code: "purpose_context_mismatch" }]);
  }
  if (isForbiddenDeclaredMimeType(input.declaredMimeType)) {
    throw unsupportedMediaTypeError();
  }
  const limits = limitsForPurpose(input.purpose);
  if (input.declaredByteSize !== undefined && input.declaredByteSize > limits.maxInputBytes) {
    throw inputTooLargeError(
      limits.maxInputBytes === MEDIA_LIMITS.videoInputMaxBytes
        ? "วิดีโอต้องมีขนาดไม่เกิน 100MB"
        : "รูปภาพต้องมีขนาดไม่เกิน 20MB",
    );
  }
  if (authorizeContext) {
    await authorizeContext({
      db,
      actor: context.actor,
      familyId,
      contextType: input.contextType,
      contextId: input.contextId,
      purpose: input.purpose,
    });
  }

  const uploadId = randomUUID();
  const tempKey = createMediaTempObjectKey({ familyId, uploadId });
  const uploadAuthorization = await signUploadAuthorization({ storage, key: tempKey, now });
  const expiresAt = new Date(
    now.getTime() + MEDIA_UPLOAD_POLICY.failedCleanupRetentionSeconds * 1000,
  );

  await db.$transaction(async (tx) => {
    await tx.mediaUpload.create({
      data: {
        id: uploadId,
        familyId,
        uploaderId: context.actor.id,
        contextType: input.contextType,
        contextId: input.contextId,
        purpose: input.purpose,
        status: "uploading",
        tempKey,
        declaredByteSize: input.declaredByteSize ?? null,
        declaredMimeType: input.declaredMimeType ?? null,
        consentAttestation: input.consentAttestation ?? false,
        aiGenerated: input.aiGenerated ?? false,
        ...(input.sourceMetadata
          ? { sourceMetadata: input.sourceMetadata as Prisma.InputJsonValue }
          : {}),
        expiresAt,
      },
    });
    await writeAuditEvent(tx, {
      action: MEDIA_AUDIT_ACTIONS.uploadInitiate,
      actorUserId: context.actor.id,
      actorRoleSummary: actorRoleSummary(context.actor, context.membership.roles),
      familyId,
      targetType: "media_upload",
      targetId: uploadId,
      outcome: "success",
      requestId,
      changeSummary: {
        purpose: input.purpose,
        contextType: input.contextType,
        declaredByteSize: input.declaredByteSize ?? null,
        consentAttestation: input.consentAttestation ?? false,
        aiGenerated: input.aiGenerated ?? false,
      },
    });
  }, DB_TRANSACTION_OPTIONS);

  return {
    uploadId,
    status: "uploading",
    purpose: input.purpose,
    uploadAuthorization,
    limits,
  };
}

function toStatusView(upload: MediaUpload): MediaUploadStatusView {
  return {
    uploadId: upload.id,
    familyId: upload.familyId,
    contextType: upload.contextType,
    contextId: upload.contextId,
    purpose: upload.purpose,
    status: upload.status,
    mediaId: upload.mediaId,
    errorCode: upload.errorCode,
    declaredByteSize: upload.declaredByteSize,
    declaredMimeType: upload.declaredMimeType,
    consentAttestation: upload.consentAttestation,
    aiGenerated: upload.aiGenerated,
    sourceMetadata: upload.sourceMetadata,
    expiresAt: upload.expiresAt.toISOString(),
    completedAt: iso(upload.completedAt),
    failedAt: iso(upload.failedAt),
    cancelledAt: iso(upload.cancelledAt),
    createdAt: upload.createdAt.toISOString(),
    updatedAt: upload.updatedAt.toISOString(),
  };
}

async function requireOwnedUpload(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  uploadId: string;
}): Promise<{ upload: MediaUpload; actor: User; roles: readonly string[] }> {
  const { db, actor, familyId, uploadId } = params;
  if (!isUuid(familyId) || !isUuid(uploadId)) throw notFoundOrNoAccessError();
  const context = await requireActiveFamilyMembership(db, actor, familyId);
  const upload = await db.mediaUpload.findFirst({
    where: { id: uploadId, familyId },
  });
  if (!upload || upload.uploaderId !== context.actor.id) throw notFoundOrNoAccessError();
  return { upload, actor: context.actor, roles: context.membership.roles };
}

export async function getMediaUpload(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  uploadId: string;
}): Promise<MediaUploadStatusView> {
  const { upload } = await requireOwnedUpload(params);
  return toStatusView(upload);
}

async function deleteStorageObjectBestEffort(
  storage: MediaObjectStorage,
  key: string,
): Promise<boolean> {
  try {
    await storage.deleteObject({ key });
    return true;
  } catch {
    return false;
  }
}

async function markUploadFailed(params: {
  db: PrismaClient;
  uploadId: string;
  errorCode: string;
  now: Date;
  tempKeyCleared?: boolean;
}): Promise<void> {
  const { db, uploadId, errorCode, now, tempKeyCleared = false } = params;
  await db.mediaUpload
    .updateMany({
      where: { id: uploadId, status: "processing" },
      data: {
        status: "failed",
        errorCode,
        failedAt: now,
        expiresAt: new Date(
          now.getTime() + MEDIA_UPLOAD_POLICY.failedCleanupRetentionSeconds * 1000,
        ),
        ...(tempKeyCleared ? { tempKey: null, tempBytes: null } : {}),
      },
    })
    .catch(() => undefined);
}

function buildUploadedDerivatives(processed: ProcessedMedia, mediaId: string, familyId: string) {
  const primaryKey = createMediaStoredObjectKey({
    familyId,
    mediaId,
    slot: "primary",
    extension: processed.primary.extension,
  });
  const derived = processed.variants.map((variant) => ({
    kind: variant.kind,
    storageKey: createMediaStoredObjectKey({
      familyId,
      mediaId,
      slot: variant.kind,
      extension: variant.extension,
    }),
    mimeType: variant.mimeType,
    bytes: variant.bytes,
    width: variant.width,
    height: variant.height,
    data: variant.bytes,
  }));
  return {
    primary: {
      kind: "primary" as const,
      storageKey: primaryKey,
      mimeType: processed.primary.mimeType,
      bytes: processed.primary.bytes,
      width: processed.primary.width,
      height: processed.primary.height,
      data: processed.primary.bytes,
    },
    derived,
  };
}

/**
 * Completes an upload with server-side content validation and derivative
 * generation. The temp input is deleted before the Media row becomes ready;
 * failures keep existing valid content untouched and leave the upload failed
 * for explicit retry/cleanup (24h).
 */
export async function completeMediaUpload(params: {
  db: PrismaClient;
  storage: MediaObjectStorage;
  actor: User;
  familyId: string;
  uploadId: string;
  requestId: string;
  authorizeContext?: MediaUploadContextAuthorizer;
  now?: Date;
}): Promise<CompleteMediaUploadResult> {
  const { db, storage, actor, familyId, uploadId, requestId, authorizeContext } = params;
  const now = params.now ?? new Date();
  const owner = await requireOwnedUpload({ db, actor, familyId, uploadId });
  if (owner.upload.status !== "uploading") {
    throw stateConflictError("ไม่สามารถยืนยันอัปโหลดในสถานะนี้ได้");
  }
  if (authorizeContext) {
    await authorizeContext({
      db,
      actor: owner.actor,
      familyId,
      contextType: owner.upload.contextType,
      contextId: owner.upload.contextId,
      purpose: owner.upload.purpose,
    });
  }

  const claimed = await db.mediaUpload.updateMany({
    where: { id: uploadId, familyId, uploaderId: owner.actor.id, status: "uploading" },
    data: { status: "processing" },
  });
  if (claimed.count !== 1) throw stateConflictError("ไม่สามารถยืนยันอัปโหลดในสถานะนี้ได้");

  const upload = await db.mediaUpload.findUniqueOrThrow({ where: { id: uploadId } });
  const tempKey = upload.tempKey;
  if (!tempKey) {
    await markUploadFailed({ db, uploadId, errorCode: "SOURCE_NOT_READY", now });
    throw sourceNotReadyError();
  }

  const allowsVideo = (MEDIA_TYPES_BY_PURPOSE[upload.purpose] as readonly string[]).includes(
    "video",
  );
  const fetchMaxBytes = allowsVideo
    ? MEDIA_LIMITS.videoInputMaxBytes
    : MEDIA_LIMITS.imageInputMaxBytes;
  let uploadedKeys: string[] = [];
  let tempDeleted = false;

  try {
    let object: Awaited<ReturnType<MediaObjectStorage["getObject"]>>;
    try {
      object = await storage.getObject({ key: tempKey, maxBytes: fetchMaxBytes });
    } catch (error) {
      if (error instanceof MediaStorageObjectTooLargeError) {
        throw inputTooLargeError(
          allowsVideo ? "วิดีโอต้องมีขนาดไม่เกิน 100MB" : "รูปภาพต้องมีขนาดไม่เกิน 20MB",
        );
      }
      if (error instanceof MediaStorageObjectNotFoundError) {
        throw sourceNotReadyError("ไม่พบไฟล์ที่อัปโหลด กรุณาอัปโหลดใหม่");
      }
      throw error;
    }
    if (object.size === 0) throw unsupportedMediaTypeError("ไฟล์ว่างเปล่า");

    const processed = await processMediaBuffer({
      buffer: Buffer.from(object.body),
      purpose: upload.purpose,
    });
    const mediaId = randomUUID();
    const built = buildUploadedDerivatives(processed, mediaId, familyId);
    const derivatives = [built.primary, ...built.derived];
    for (const derivative of derivatives) {
      await storage.putObject({
        key: derivative.storageKey,
        body: derivative.data,
        contentType: derivative.mimeType,
      });
      uploadedKeys.push(derivative.storageKey);
    }

    try {
      await storage.deleteObject({ key: tempKey });
      tempDeleted = true;
    } catch (error) {
      throw error;
    }

    const result: CompleteMediaUploadResult = {
      mediaId,
      status: "ready",
      type: processed.type,
      purpose: upload.purpose,
      mimeType: processed.mimeType,
      width: processed.width,
      height: processed.height,
      durationSeconds: processed.type === "video" ? processed.durationSeconds : null,
      bytes: processed.primary.bytes.byteLength,
      variants: derivatives.map((derivative) => ({
        kind: derivative.kind,
        mimeType: derivative.mimeType,
        width: derivative.width,
        height: derivative.height,
        bytes: derivative.bytes.byteLength,
      })),
    };

    await db.$transaction(async (tx) => {
      await tx.media.create({
        data: {
          id: mediaId,
          familyId,
          uploaderId: upload.uploaderId,
          type: processed.type,
          purpose: upload.purpose,
          status: "ready",
          visibility: "visible",
          consentHold: false,
          primaryStorageKey: built.primary.storageKey,
          primaryBytes: processed.primary.bytes.byteLength,
          mimeType: processed.mimeType,
          width: processed.width,
          height: processed.height,
          durationSeconds: processed.type === "video" ? processed.durationSeconds : null,
          ...(upload.sourceMetadata === null || upload.sourceMetadata === undefined
            ? {}
            : { sourceMetadata: upload.sourceMetadata as Prisma.InputJsonValue }),
          revision: 1,
        },
      });
      await tx.mediaVariant.createMany({
        data: derivatives.map((derivative) => ({
          mediaId,
          kind: derivative.kind,
          storageKey: derivative.storageKey,
          mimeType: derivative.mimeType,
          bytes: derivative.bytes.byteLength,
          width: derivative.width,
          height: derivative.height,
        })),
      });
      const updated = await tx.mediaUpload.updateMany({
        where: { id: uploadId, status: "processing" },
        data: {
          status: "ready",
          mediaId,
          tempKey: null,
          tempBytes: null,
          errorCode: null,
          completedAt: now,
          failedAt: null,
          cancelledAt: null,
        },
      });
      if (updated.count !== 1) throw stateConflictError();
      await writeAuditEvent(tx, {
        action: MEDIA_AUDIT_ACTIONS.uploadComplete,
        actorUserId: owner.actor.id,
        actorRoleSummary: actorRoleSummary(owner.actor, owner.roles),
        familyId,
        targetType: "media",
        targetId: mediaId,
        outcome: "success",
        requestId,
        changeSummary: {
          uploadId,
          type: processed.type,
          purpose: upload.purpose,
          bytes: processed.primary.bytes.byteLength,
          width: processed.width,
          height: processed.height,
          durationSeconds: processed.type === "video" ? processed.durationSeconds : null,
          variants: derivatives.map((derivative) => derivative.kind),
        },
      });
    }, DB_TRANSACTION_OPTIONS);

    uploadedKeys = [];
    return result;
  } catch (error) {
    if (uploadedKeys.length > 0) {
      for (const key of uploadedKeys) {
        await deleteStorageObjectBestEffort(storage, key);
      }
    }
    if (error instanceof ApiError) {
      await markUploadFailed({
        db,
        uploadId,
        errorCode: error.code,
        now,
        tempKeyCleared: tempDeleted,
      });
      throw error;
    }
    if (error instanceof MediaStorageError) {
      await markUploadFailed({
        db,
        uploadId,
        errorCode: "SERVICE_UNAVAILABLE",
        now,
        tempKeyCleared: tempDeleted,
      });
      throw serviceUnavailableError();
    }
    await markUploadFailed({
      db,
      uploadId,
      errorCode: "INTERNAL_ERROR",
      now,
      tempKeyCleared: tempDeleted,
    });
    throw error;
  }
}

export async function cancelMediaUpload(params: {
  db: PrismaClient;
  storage: MediaObjectStorage | null;
  actor: User;
  familyId: string;
  uploadId: string;
  requestId: string;
  now?: Date;
}): Promise<void> {
  const { db, storage, actor, familyId, uploadId, requestId } = params;
  const now = params.now ?? new Date();
  const owner = await requireOwnedUpload({ db, actor, familyId, uploadId });
  if (owner.upload.status === "cancelled") return;
  if (owner.upload.status === "ready" || owner.upload.status === "processing") {
    throw stateConflictError("ไม่สามารถยกเลิกอัปโหลดในสถานะนี้ได้");
  }
  const previousStatus = owner.upload.status;

  await db.$transaction(async (tx) => {
    const updated = await tx.mediaUpload.updateMany({
      where: {
        id: uploadId,
        familyId,
        uploaderId: owner.actor.id,
        status: { in: ["pending", "uploading", "failed", "expired"] },
      },
      data: {
        status: "cancelled",
        cancelledAt: now,
        errorCode: null,
        expiresAt: new Date(
          now.getTime() + MEDIA_UPLOAD_POLICY.failedCleanupRetentionSeconds * 1000,
        ),
      },
    });
    if (updated.count !== 1) throw stateConflictError("ไม่สามารถยกเลิกอัปโหลดในสถานะนี้ได้");
    await writeAuditEvent(tx, {
      action: MEDIA_AUDIT_ACTIONS.uploadCancel,
      actorUserId: owner.actor.id,
      actorRoleSummary: actorRoleSummary(owner.actor, owner.roles),
      familyId,
      targetType: "media_upload",
      targetId: uploadId,
      outcome: "success",
      requestId,
      changeSummary: { previousStatus },
    });
  }, DB_TRANSACTION_OPTIONS);

  if (storage && owner.upload.tempKey) {
    const deleted = await deleteStorageObjectBestEffort(storage, owner.upload.tempKey);
    if (deleted) {
      await db.mediaUpload
        .updateMany({
          where: { id: uploadId, status: "cancelled", tempKey: owner.upload.tempKey },
          data: { tempKey: null, tempBytes: null },
        })
        .catch(() => undefined);
    }
  }
}

export async function retryMediaUpload(params: {
  db: PrismaClient;
  storage: MediaObjectStorage;
  actor: User;
  familyId: string;
  uploadId: string;
  requestId: string;
  authorizeContext?: MediaUploadContextAuthorizer;
  now?: Date;
}): Promise<MediaUploadAuthorizationView> {
  const { db, storage, familyId, uploadId, requestId, authorizeContext } = params;
  const now = params.now ?? new Date();
  const owner = await requireOwnedUpload({ db, actor: params.actor, familyId, uploadId });
  const upload = owner.upload;
  if (!["failed", "cancelled", "expired"].includes(upload.status)) {
    throw stateConflictError("ไม่สามารถลองอัปโหลดใหม่ในสถานะนี้ได้");
  }
  if (authorizeContext) {
    await authorizeContext({
      db,
      actor: owner.actor,
      familyId,
      contextType: upload.contextType,
      contextId: upload.contextId,
      purpose: upload.purpose,
    });
  }
  if (upload.tempKey) {
    const deleted = await deleteStorageObjectBestEffort(storage, upload.tempKey);
    if (!deleted) throw serviceUnavailableError();
  }

  const newTempKey = createMediaTempObjectKey({ familyId, uploadId });
  const uploadAuthorization = await signUploadAuthorization({
    storage,
    key: newTempKey,
    now,
  });
  await db.$transaction(async (tx) => {
    const updated = await tx.mediaUpload.updateMany({
      where: {
        id: uploadId,
        familyId,
        uploaderId: owner.actor.id,
        status: { in: ["failed", "cancelled", "expired"] },
      },
      data: {
        status: "uploading",
        tempKey: newTempKey,
        tempBytes: null,
        errorCode: null,
        failedAt: null,
        cancelledAt: null,
        completedAt: null,
        expiresAt: new Date(
          now.getTime() + MEDIA_UPLOAD_POLICY.failedCleanupRetentionSeconds * 1000,
        ),
      },
    });
    if (updated.count !== 1) throw stateConflictError("ไม่สามารถลองอัปโหลดใหม่ในสถานะนี้ได้");
    await writeAuditEvent(tx, {
      action: MEDIA_AUDIT_ACTIONS.uploadRetry,
      actorUserId: owner.actor.id,
      actorRoleSummary: actorRoleSummary(owner.actor, owner.roles),
      familyId,
      targetType: "media_upload",
      targetId: uploadId,
      outcome: "success",
      requestId,
      changeSummary: { previousStatus: upload.status, purpose: upload.purpose },
    });
  }, DB_TRANSACTION_OPTIONS);

  return {
    uploadId,
    status: "uploading",
    purpose: upload.purpose,
    uploadAuthorization,
    limits: limitsForPurpose(upload.purpose),
  };
}

/**
 * Internal cleanup hook for failed/cancelled/abandoned uploads after the 24h
 * retention window. Deletes only temporary input objects; ready media and
 * their variants are never touched.
 */
export async function cleanupExpiredMediaUploads(params: {
  db: PrismaClient;
  storage: MediaObjectStorage;
  now?: Date;
}): Promise<{ expiredUploads: number; deletedObjects: number }> {
  const { db, storage } = params;
  const now = params.now ?? new Date();
  const candidates = await db.mediaUpload.findMany({
    where: {
      expiresAt: { lte: now },
      status: { notIn: ["processing", "ready"] },
      OR: [{ tempKey: { not: null } }, { status: { in: ["pending", "uploading"] } }],
    },
    orderBy: [{ expiresAt: "asc" }],
    take: 200,
  });
  let expiredUploads = 0;
  let deletedObjects = 0;
  for (const upload of candidates) {
    const terminalStatus =
      upload.status === "pending" || upload.status === "uploading" ? "expired" : upload.status;
    if (!upload.tempKey) {
      if (terminalStatus !== upload.status) {
        const updated = await db.mediaUpload
          .updateMany({
            where: { id: upload.id, status: upload.status, expiresAt: { lte: now } },
            data: { status: terminalStatus },
          })
          .catch(() => ({ count: 0 }));
        if (updated.count === 1) expiredUploads += 1;
      }
      continue;
    }
    const originalKey = upload.tempKey;
    // Claim the row atomically before deleting the object so a concurrent
    // complete/cancel transition (e.g. uploading -> processing) is never raced.
    const claimed = await db.mediaUpload
      .updateMany({
        where: {
          id: upload.id,
          status: upload.status,
          tempKey: originalKey,
          expiresAt: { lte: now },
        },
        data: {
          tempKey: null,
          tempBytes: null,
          ...(terminalStatus !== upload.status ? { status: terminalStatus } : {}),
        },
      })
      .catch(() => ({ count: 0 }));
    if (claimed.count !== 1) continue;
    const deleted = await deleteStorageObjectBestEffort(storage, originalKey);
    if (deleted) {
      deletedObjects += 1;
      expiredUploads += 1;
    } else {
      // Keep the key for the next cleanup pass; do not clobber a newer retry key.
      await db.mediaUpload
        .updateMany({
          where: { id: upload.id, status: terminalStatus, tempKey: null },
          data: { tempKey: originalKey },
        })
        .catch(() => undefined);
    }
  }
  return { expiredUploads, deletedObjects };
}
