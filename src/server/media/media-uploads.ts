import { randomUUID } from "node:crypto";
import {
  Prisma,
  type IdempotencyRecord,
  type MediaUpload,
  type MediaUploadContextType,
  type PrismaClient,
  type User,
} from "@/generated/prisma/client";
import {
  MEDIA_AUDIT_ACTIONS,
  MEDIA_DUPLICATE_POLICY,
  MEDIA_LIMITS,
  MEDIA_UPLOAD_POLICY,
  isPurposeAllowedForContext,
  maxInputBytesForPurpose,
  type MediaPurpose,
} from "@/domain/constants/media";
import type { InitiateMediaUploadInput, MediaDuplicateChoiceInput } from "@/domain/schemas/media";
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
  storageFullError,
  unsupportedMediaTypeError,
  validationFailedError,
} from "@/server/http/api-errors";
import {
  commitMediaUploadReservation,
  convertUploadReservationToPendingCleanup,
  releaseUploadStorageReservation,
  renewMediaUploadStorageReservation,
  reserveMediaUploadStorage,
  resizeMediaUploadReservation,
} from "@/server/quotas/storage-accounting";
import {
  MediaStorageError,
  MediaStorageObjectNotFoundError,
  MediaStorageObjectTooLargeError,
  type MediaObjectStorage,
} from "./media-object-storage";
import {
  assertMediaUploadReplayAccess,
  requireActiveFamilyMembership,
} from "./media-authorization";
import {
  assertUploadConcurrencyAvailable,
  assertUploadLimitsAvailable,
  lockUploadLimitsForUser,
} from "./media-upload-limits";
import { processMediaBuffer, type ProcessedMedia } from "./media-media-processor";
import { sha256HexOfBytes } from "./r2-sigv4";
import { createMediaStoredObjectKey, createMediaTempObjectKey } from "./media-storage-keys";
import {
  PROFILE_MEDIA_PURPOSES,
  duplicateCandidatePurposesForUpload,
  isDuplicateCandidateForUpload,
  isProfileDuplicateUpload,
  supportsDuplicateImageCheck,
} from "./media-duplicate-policy";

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

export type MediaDuplicateCandidateView = {
  mediaId: string;
  purpose: MediaPurpose;
  width: number | null;
  height: number | null;
  sourceMetadata: {
    name: string | null;
    photoDate: string | null;
  };
};

export type CompleteReadyMediaResult = {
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

export type CompleteMediaUploadDuplicateResult = {
  status: "duplicate_choice_required";
  uploadId: string;
  purpose: MediaPurpose;
  duplicateCandidates: MediaDuplicateCandidateView[];
};

export type CompleteMediaUploadResult =
  CompleteReadyMediaResult | CompleteMediaUploadDuplicateResult;

export type DuplicateChoiceUseExistingResult = {
  choice: "use_existing";
  status: "ready";
  mediaId: string;
  type: "image" | "video";
  purpose: MediaPurpose;
  mimeType: string;
  width: number | null;
  height: number | null;
};

export type DuplicateChoiceUploadNewResult = CompleteReadyMediaResult & {
  choice: "upload_new";
};

export type DuplicateChoiceResult =
  DuplicateChoiceUseExistingResult | DuplicateChoiceUploadNewResult;

export type MediaUploadContextAuthorizer = (params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  contextType: MediaUpload["contextType"];
  contextId: string;
  purpose: MediaPurpose;
}) => Promise<void>;

function limitsForPurpose(purpose: MediaPurpose): MediaUploadLimitsView {
  return {
    maxInputBytes: maxInputBytesForPurpose(purpose),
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

function candidateMetadata(raw: unknown): { name: string | null; photoDate: string | null } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { name: null, photoDate: null };
  }
  const record = raw as Record<string, unknown>;
  return {
    name: typeof record.name === "string" && record.name.trim() ? record.name.trim() : null,
    photoDate:
      typeof record.photoDate === "string" && record.photoDate.trim()
        ? record.photoDate.trim()
        : null,
  };
}

function toDuplicateCandidate(media: {
  id: string;
  purpose: MediaPurpose;
  width: number | null;
  height: number | null;
  sourceMetadata: unknown;
}): MediaDuplicateCandidateView {
  return {
    mediaId: media.id,
    purpose: media.purpose,
    width: media.width,
    height: media.height,
    sourceMetadata: candidateMetadata(media.sourceMetadata),
  };
}

const duplicateCandidateSelect = {
  id: true,
  type: true,
  purpose: true,
  mimeType: true,
  width: true,
  height: true,
  status: true,
  visibility: true,
  consentHold: true,
  upload: { select: { contextType: true, contextId: true, purpose: true } },
} satisfies Prisma.MediaSelect;

type DuplicateUploadTarget = Pick<MediaUpload, "contextType" | "contextId" | "purpose">;

/**
 * Exact-byte duplicate lookup for profile and memory draft image uploads.
 * Only ready, visible, non-hold files usable for this target are offered;
 * other Families, hidden/held media, other drafts, and unsupported sources
 * never surface.
 */
export async function findMediaDuplicateCandidates(params: {
  db: PrismaClient;
  familyId: string;
  upload: DuplicateUploadTarget;
  inputSha256: string;
}): Promise<MediaDuplicateCandidateView[]> {
  const { db, familyId, upload, inputSha256 } = params;
  const purposes = duplicateCandidatePurposesForUpload(upload);
  if (!purposes) return [];
  const rows = await db.media.findMany({
    where: {
      familyId,
      inputSha256,
      type: "image",
      status: "ready",
      visibility: "visible",
      consentHold: false,
      purpose: { in: [...purposes] },
      upload: {
        is: isProfileDuplicateUpload(upload)
          ? {
              contextType: "member",
              purpose: { in: [...PROFILE_MEDIA_PURPOSES] },
            }
          : {
              OR: [
                {
                  contextType: "member",
                  purpose: { in: [...PROFILE_MEDIA_PURPOSES] },
                },
                {
                  contextType: "memory_draft",
                  contextId: upload.contextId,
                  purpose: { in: [...purposes] },
                },
              ],
            },
      },
    },
    select: {
      ...duplicateCandidateSelect,
      sourceMetadata: true,
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: MEDIA_DUPLICATE_POLICY.maxCandidates * 4,
  });
  return rows
    .filter((row) => isDuplicateCandidateForUpload(upload, row))
    .slice(0, MEDIA_DUPLICATE_POLICY.maxCandidates)
    .map(toDuplicateCandidate);
}

async function findEligibleDuplicateCandidate(params: {
  db: PrismaClient;
  familyId: string;
  upload: DuplicateUploadTarget;
  mediaId: string;
  inputSha256?: string;
}) {
  const { db, familyId, upload, mediaId, inputSha256 } = params;
  const purposes = duplicateCandidatePurposesForUpload(upload);
  if (!purposes) return null;
  const candidate = await db.media.findFirst({
    where: {
      id: mediaId,
      familyId,
      ...(inputSha256 === undefined ? {} : { inputSha256 }),
      type: "image",
      status: "ready",
      visibility: "visible",
      consentHold: false,
      purpose: { in: [...purposes] },
    },
    select: duplicateCandidateSelect,
  });
  if (!candidate || !isDuplicateCandidateForUpload(upload, candidate)) return null;
  return candidate;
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
    await lockUploadLimitsForUser(tx, context.actor.id);
    await assertUploadLimitsAvailable(tx, context.actor.id, now);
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
    await reserveMediaUploadStorage({
      tx,
      familyId,
      uploadId,
      bytes: BigInt(input.declaredByteSize ?? limits.maxInputBytes),
      expiresAt,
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
  familyId: string;
  uploadId: string;
  errorCode: string;
  now: Date;
  tempPresent: boolean;
  tempBytes?: number | null;
}): Promise<void> {
  const { db, familyId, uploadId, errorCode, now, tempPresent, tempBytes } = params;
  try {
    await db.$transaction(async (tx) => {
      await convertUploadReservationToPendingCleanup({
        tx,
        familyId,
        uploadId,
        pendingBytes: tempPresent
          ? tempBytes !== undefined && tempBytes !== null
            ? BigInt(tempBytes)
            : null
          : 0n,
      });
      await tx.mediaUpload.updateMany({
        where: { id: uploadId, status: "processing" },
        data: {
          status: "failed",
          errorCode,
          failedAt: now,
          expiresAt: new Date(
            now.getTime() + MEDIA_UPLOAD_POLICY.failedCleanupRetentionSeconds * 1000,
          ),
          ...(tempPresent
            ? tempBytes !== undefined && tempBytes !== null
              ? { tempBytes }
              : {}
            : { tempKey: null, tempBytes: null }),
        },
      });
    }, DB_TRANSACTION_OPTIONS);
  } catch {
    // Best effort: cleanup/reconciliation can repair storage ledger drift.
  }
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
  skipDuplicateCheck?: boolean;
  recordDuplicateUploadNewAudit?: boolean;
}): Promise<CompleteMediaUploadResult> {
  const {
    db,
    storage,
    actor,
    familyId,
    uploadId,
    requestId,
    authorizeContext,
    skipDuplicateCheck = false,
    recordDuplicateUploadNewAudit = false,
  } = params;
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
    await markUploadFailed({
      db,
      familyId,
      uploadId,
      errorCode: "SOURCE_NOT_READY",
      now,
      tempPresent: false,
    });
    throw sourceNotReadyError();
  }

  const fetchMaxBytes = maxInputBytesForPurpose(upload.purpose);
  let uploadedKeys: string[] = [];
  let tempPresent = false;
  let actualInputBytes: number | null = null;

  try {
    let object: Awaited<ReturnType<MediaObjectStorage["getObject"]>>;
    try {
      object = await storage.getObject({ key: tempKey, maxBytes: fetchMaxBytes });
      tempPresent = true;
    } catch (error) {
      if (error instanceof MediaStorageObjectTooLargeError) {
        tempPresent = true;
        throw inputTooLargeError(
          fetchMaxBytes === MEDIA_LIMITS.videoInputMaxBytes
            ? "วิดีโอต้องมีขนาดไม่เกิน 100MB"
            : "รูปภาพต้องมีขนาดไม่เกิน 20MB",
        );
      }
      if (error instanceof MediaStorageObjectNotFoundError) {
        tempPresent = false;
        throw sourceNotReadyError("ไม่พบไฟล์ที่อัปโหลด กรุณาอัปโหลดใหม่");
      }
      tempPresent = true;
      throw error;
    }
    if (object.size === 0) throw unsupportedMediaTypeError("ไฟล์ว่างเปล่า");
    const inputBytes = object.size;
    actualInputBytes = inputBytes;
    await db.$transaction(async (tx) => {
      await resizeMediaUploadReservation({
        tx,
        familyId,
        uploadId,
        newBytes: BigInt(inputBytes),
      });
      await tx.mediaUpload.update({
        where: { id: uploadId },
        data: { tempBytes: inputBytes },
      });
    }, DB_TRANSACTION_OPTIONS);

    const inputBuffer = Buffer.from(object.body);
    const inputSha256 = sha256HexOfBytes(object.body);
    if (!skipDuplicateCheck) {
      const candidates = await findMediaDuplicateCandidates({
        db,
        familyId,
        upload,
        inputSha256,
      });
      if (candidates.length > 0) {
        const reverted = await db.mediaUpload.updateMany({
          where: { id: uploadId, status: "processing", tempKey },
          data: { status: "uploading" },
        });
        if (reverted.count !== 1) throw stateConflictError();
        return {
          status: "duplicate_choice_required",
          uploadId,
          purpose: upload.purpose,
          duplicateCandidates: candidates,
        };
      }
    }

    const processed = await processMediaBuffer({
      buffer: inputBuffer,
      purpose: upload.purpose,
    });
    const mediaId = randomUUID();
    const built = buildUploadedDerivatives(processed, mediaId, familyId);
    const derivatives = [built.primary, ...built.derived];
    const outputBytes = derivatives.reduce(
      (total, derivative) => total + BigInt(derivative.bytes.byteLength),
      0n,
    );
    await db.$transaction(async (tx) => {
      await resizeMediaUploadReservation({
        tx,
        familyId,
        uploadId,
        newBytes: BigInt(inputBytes) + outputBytes,
      });
    }, DB_TRANSACTION_OPTIONS);

    for (const derivative of derivatives) {
      await storage.putObject({
        key: derivative.storageKey,
        body: derivative.data,
        contentType: derivative.mimeType,
      });
      uploadedKeys.push(derivative.storageKey);
    }

    await storage.deleteObject({ key: tempKey });
    tempPresent = false;

    const result: CompleteReadyMediaResult = {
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
      await commitMediaUploadReservation({
        tx,
        familyId,
        uploadId,
        outputBytes,
      });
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
          inputSha256,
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
      if (recordDuplicateUploadNewAudit) {
        await writeAuditEvent(tx, {
          action: MEDIA_AUDIT_ACTIONS.uploadDuplicateUploadNew,
          actorUserId: owner.actor.id,
          actorRoleSummary: actorRoleSummary(owner.actor, owner.roles),
          familyId,
          targetType: "media_upload",
          targetId: uploadId,
          outcome: "success",
          requestId,
          changeSummary: { mediaId, purpose: upload.purpose },
        });
      }
    }, DB_TRANSACTION_OPTIONS);

    uploadedKeys = [];
    return result;
  } catch (error) {
    if (uploadedKeys.length > 0) {
      for (const key of uploadedKeys) {
        await deleteStorageObjectBestEffort(storage, key);
      }
    }
    const tempBytes = actualInputBytes ?? undefined;
    if (error instanceof ApiError) {
      await markUploadFailed({
        db,
        familyId,
        uploadId,
        errorCode: error.code,
        now,
        tempPresent,
        tempBytes,
      });
      throw error;
    }
    if (error instanceof MediaStorageError) {
      await markUploadFailed({
        db,
        familyId,
        uploadId,
        errorCode: "SERVICE_UNAVAILABLE",
        now,
        tempPresent,
        tempBytes,
      });
      throw serviceUnavailableError();
    }
    await markUploadFailed({
      db,
      familyId,
      uploadId,
      errorCode: "INTERNAL_ERROR",
      now,
      tempPresent,
      tempBytes,
    });
    throw error;
  }
}

export async function chooseMediaUploadDuplicate(params: {
  db: PrismaClient;
  storage: MediaObjectStorage;
  actor: User;
  familyId: string;
  uploadId: string;
  input: MediaDuplicateChoiceInput;
  requestId: string;
  authorizeContext?: MediaUploadContextAuthorizer;
  now?: Date;
}): Promise<DuplicateChoiceResult> {
  const { db, storage, actor, familyId, uploadId, input, requestId, authorizeContext } = params;
  const now = params.now ?? new Date();
  const owner = await requireOwnedUpload({ db, actor, familyId, uploadId });
  if (owner.upload.status !== "uploading") {
    throw stateConflictError("ไม่สามารถเลือกตัวเลือกไฟล์ซ้ำในสถานะนี้ได้");
  }
  if (!supportsDuplicateImageCheck(owner.upload)) {
    throw stateConflictError("ไม่พบตัวเลือกไฟล์ซ้ำสำหรับการอัปโหลดนี้");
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
  if (input.choice === "upload_new") {
    const ready = await completeMediaUpload({
      db,
      storage,
      actor: owner.actor,
      familyId,
      uploadId,
      requestId,
      now,
      authorizeContext,
      skipDuplicateCheck: true,
      recordDuplicateUploadNewAudit: true,
    });
    if (ready.status !== "ready") throw stateConflictError();
    return { ...ready, choice: "upload_new" };
  }

  const tempKey = owner.upload.tempKey;
  if (!tempKey) throw sourceNotReadyError("ไม่พบไฟล์ที่อัปโหลด กรุณาอัปโหลดใหม่");
  const fetchMaxBytes = maxInputBytesForPurpose(owner.upload.purpose);
  let object: Awaited<ReturnType<MediaObjectStorage["getObject"]>>;
  try {
    object = await storage.getObject({ key: tempKey, maxBytes: fetchMaxBytes });
  } catch (error) {
    if (error instanceof MediaStorageObjectTooLargeError) throw inputTooLargeError();
    if (error instanceof MediaStorageObjectNotFoundError) {
      throw sourceNotReadyError("ไม่พบไฟล์ที่อัปโหลด กรุณาอัปโหลดใหม่");
    }
    throw serviceUnavailableError();
  }
  if (object.size === 0) throw unsupportedMediaTypeError("ไฟล์ว่างเปล่า");
  const inputSha256 = sha256HexOfBytes(object.body);
  const candidate = await findEligibleDuplicateCandidate({
    db,
    familyId,
    upload: owner.upload,
    mediaId: input.existingMediaId,
    inputSha256,
  });
  if (!candidate) {
    throw stateConflictError("ไม่สามารถใช้รูปเดิมนี้ได้ กรุณาเลือกอัปโหลดใหม่");
  }
  try {
    await storage.deleteObject({ key: tempKey });
  } catch {
    throw serviceUnavailableError();
  }
  await db.$transaction(async (tx) => {
    const updated = await tx.mediaUpload.updateMany({
      where: {
        id: uploadId,
        familyId,
        uploaderId: owner.actor.id,
        status: "uploading",
        tempKey,
      },
      data: {
        status: "cancelled",
        tempKey: null,
        tempBytes: null,
        cancelledAt: now,
        errorCode: null,
        expiresAt: new Date(
          now.getTime() + MEDIA_UPLOAD_POLICY.failedCleanupRetentionSeconds * 1000,
        ),
      },
    });
    if (updated.count !== 1) throw stateConflictError();
    await releaseUploadStorageReservation({ tx, familyId, uploadId });
    await writeAuditEvent(tx, {
      action: MEDIA_AUDIT_ACTIONS.uploadDuplicateUseExisting,
      actorUserId: owner.actor.id,
      actorRoleSummary: actorRoleSummary(owner.actor, owner.roles),
      familyId,
      targetType: "media_upload",
      targetId: uploadId,
      outcome: "success",
      requestId,
      changeSummary: { existingMediaId: candidate.id, purpose: owner.upload.purpose },
    });
  }, DB_TRANSACTION_OPTIONS);
  return {
    choice: "use_existing",
    status: "ready",
    mediaId: candidate.id,
    type: candidate.type,
    purpose: candidate.purpose,
    mimeType: candidate.mimeType,
    width: candidate.width,
    height: candidate.height,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function isDuplicateCandidateCurrentlyEligible(params: {
  db: PrismaClient;
  familyId: string;
  upload: DuplicateUploadTarget;
  mediaId: string;
}): Promise<boolean> {
  const candidate = await findEligibleDuplicateCandidate({
    db: params.db,
    familyId: params.familyId,
    upload: params.upload,
    mediaId: params.mediaId,
  });
  return candidate !== null;
}

/**
 * Replays of a duplicate-required complete response re-check that every
 * offered candidate is still visible/eligible for the target context and the
 * upload is still waiting; hidden/revoked files are never replayed.
 */
export async function assertMediaUploadCompleteReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  uploadId: string;
  record: IdempotencyRecord;
  authorizeContext?: MediaUploadContextAuthorizer;
}): Promise<void> {
  const { db, actor, familyId, uploadId, record, authorizeContext } = params;
  const result = isRecord(record.resultJson) ? record.resultJson : null;
  if (result?.status !== "duplicate_choice_required") {
    await assertMediaUploadReplayAccess({ db, actor, familyId, uploadId, requireReadyMedia: true });
    return;
  }
  if (!isUuid(familyId) || !isUuid(uploadId)) throw notFoundOrNoAccessError();
  const context = await requireActiveFamilyMembership(db, actor, familyId);
  const upload = await db.mediaUpload.findFirst({ where: { id: uploadId, familyId } });
  if (
    !upload ||
    upload.uploaderId !== context.actor.id ||
    upload.status !== "uploading" ||
    !upload.tempKey
  ) {
    throw stateConflictError();
  }
  if (authorizeContext) {
    await authorizeContext({
      db,
      actor: context.actor,
      familyId,
      contextType: upload.contextType,
      contextId: upload.contextId,
      purpose: upload.purpose,
    });
  }
  const candidates = Array.isArray(result.duplicateCandidates) ? result.duplicateCandidates : [];
  const ids = candidates.flatMap((candidate) =>
    isRecord(candidate) && typeof candidate.mediaId === "string" ? [candidate.mediaId] : [],
  );
  if (ids.length === 0) throw notFoundOrNoAccessError();
  for (const mediaId of ids) {
    if (
      !(await isDuplicateCandidateCurrentlyEligible({
        db,
        familyId,
        upload,
        mediaId,
      }))
    ) {
      throw notFoundOrNoAccessError();
    }
  }
}

export async function assertMediaUploadDuplicateChoiceReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  uploadId: string;
  record: IdempotencyRecord;
  authorizeContext?: MediaUploadContextAuthorizer;
}): Promise<void> {
  const { db, actor, familyId, uploadId, record, authorizeContext } = params;
  if (!isUuid(familyId) || !isUuid(uploadId)) throw notFoundOrNoAccessError();
  const context = await requireActiveFamilyMembership(db, actor, familyId);
  const upload = await db.mediaUpload.findFirst({ where: { id: uploadId, familyId } });
  if (!upload || upload.uploaderId !== context.actor.id) throw notFoundOrNoAccessError();
  if (authorizeContext) {
    await authorizeContext({
      db,
      actor: context.actor,
      familyId,
      contextType: upload.contextType,
      contextId: upload.contextId,
      purpose: upload.purpose,
    });
  }
  const result = isRecord(record.resultJson) ? record.resultJson : null;
  if (result?.choice === "use_existing") {
    const mediaId = typeof result.mediaId === "string" ? result.mediaId : "";
    if (
      !mediaId ||
      !(await isDuplicateCandidateCurrentlyEligible({
        db,
        familyId,
        upload,
        mediaId,
      }))
    ) {
      throw notFoundOrNoAccessError();
    }
    return;
  }
  if (!upload.mediaId) throw notFoundOrNoAccessError();
  const visibleMedia = await db.media.count({
    where: {
      id: upload.mediaId,
      familyId,
      status: "ready",
      visibility: "visible",
      consentHold: false,
    },
  });
  if (visibleMedia !== 1) throw notFoundOrNoAccessError();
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

  const oldTempKey = owner.upload.tempKey;
  const tempBytes = owner.upload.tempBytes;
  if (oldTempKey && storage) {
    const deleted = await deleteStorageObjectBestEffort(storage, oldTempKey);
    await db
      .$transaction(async (tx) => {
        if (deleted) {
          await releaseUploadStorageReservation({ tx, familyId, uploadId });
          await tx.mediaUpload.updateMany({
            where: { id: uploadId, status: "cancelled", tempKey: oldTempKey },
            data: { tempKey: null, tempBytes: null },
          });
        } else {
          await convertUploadReservationToPendingCleanup({
            tx,
            familyId,
            uploadId,
            pendingBytes: tempBytes !== null ? BigInt(tempBytes) : null,
          });
        }
      }, DB_TRANSACTION_OPTIONS)
      .catch(() => undefined);
  } else if (oldTempKey) {
    await db
      .$transaction(async (tx) => {
        await convertUploadReservationToPendingCleanup({
          tx,
          familyId,
          uploadId,
          pendingBytes: tempBytes !== null ? BigInt(tempBytes) : null,
        });
      }, DB_TRANSACTION_OPTIONS)
      .catch(() => undefined);
  } else {
    await db
      .$transaction(async (tx) => {
        await releaseUploadStorageReservation({ tx, familyId, uploadId });
      }, DB_TRANSACTION_OPTIONS)
      .catch(() => undefined);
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
  await assertUploadConcurrencyAvailable(db, owner.actor.id, now);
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
  const newReservationBytes = BigInt(
    upload.declaredByteSize ?? maxInputBytesForPurpose(upload.purpose),
  );
  const expiresAt = new Date(
    now.getTime() + MEDIA_UPLOAD_POLICY.failedCleanupRetentionSeconds * 1000,
  );
  let renewed = false;
  await db.$transaction(async (tx) => {
    await lockUploadLimitsForUser(tx, owner.actor.id);
    await assertUploadConcurrencyAvailable(tx, owner.actor.id, now);
    const storageRenewed = await renewMediaUploadStorageReservation({
      tx,
      familyId,
      uploadId,
      newBytes: newReservationBytes,
      expiresAt,
    });
    if (!storageRenewed) {
      await tx.mediaUpload.updateMany({
        where: {
          id: uploadId,
          familyId,
          uploaderId: owner.actor.id,
          status: { in: ["failed", "cancelled", "expired"] },
        },
        data: { tempKey: null, tempBytes: null },
      });
      return;
    }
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
        expiresAt,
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
    renewed = true;
  }, DB_TRANSACTION_OPTIONS);
  if (!renewed) throw storageFullError();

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
        const updated = await db
          .$transaction(async (tx) => {
            await releaseUploadStorageReservation({
              tx,
              familyId: upload.familyId,
              uploadId: upload.id,
            });
            return tx.mediaUpload.updateMany({
              where: { id: upload.id, status: upload.status, expiresAt: { lte: now } },
              data: { status: terminalStatus },
            });
          }, DB_TRANSACTION_OPTIONS)
          .catch(() => ({ count: 0 }));
        if (updated.count === 1) expiredUploads += 1;
      } else {
        await db
          .$transaction(async (tx) => {
            await releaseUploadStorageReservation({
              tx,
              familyId: upload.familyId,
              uploadId: upload.id,
            });
          }, DB_TRANSACTION_OPTIONS)
          .catch(() => undefined);
      }
      continue;
    }
    const originalKey = upload.tempKey;
    const originalTempBytes = upload.tempBytes;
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
      await db
        .$transaction(async (tx) => {
          await releaseUploadStorageReservation({
            tx,
            familyId: upload.familyId,
            uploadId: upload.id,
          });
        }, DB_TRANSACTION_OPTIONS)
        .catch(() => undefined);
      deletedObjects += 1;
      expiredUploads += 1;
    } else {
      // Keep the key and pending reservation for the next cleanup pass; do not
      // clobber a newer retry key.
      await db.mediaUpload
        .updateMany({
          where: { id: upload.id, status: terminalStatus, tempKey: null },
          data: { tempKey: originalKey, tempBytes: originalTempBytes },
        })
        .catch(() => undefined);
    }
  }
  return { expiredUploads, deletedObjects };
}
