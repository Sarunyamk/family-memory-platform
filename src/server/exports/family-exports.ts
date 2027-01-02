import { createHash } from "node:crypto";
import type { ExportJob, PrismaClient, User } from "@/generated/prisma/client";
import {
  EXPORT_AUDIT_ACTIONS,
  EXPORT_FAILURE_CODES,
  EXPORT_LIST_DEFAULT_LIMIT,
  EXPORT_MAX_ARTIFACT_BYTES,
  EXPORT_MAX_MEDIA_FILES,
  EXPORT_ZIP_MIME_TYPE,
} from "@/domain/constants/exports";
import type { ListFamilyExportsQuery } from "@/domain/schemas/exports";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { actorHasCapability } from "@/server/families/evaluate-member-capabilities";
import { requireFamilyMemberOrSuperAdmin, type DbClient } from "@/server/families/family-access";
import { ApiError } from "@/server/http/api-error";
import {
  exportExpiredError,
  exportInvalidatedError,
  exportNotReadyError,
  forbiddenError,
  notFoundOrNoAccessError,
  serviceUnavailableError,
  stateConflictError,
} from "@/server/http/api-errors";
import { decodeTimeIdCursor, encodeTimeIdCursor } from "@/server/http/time-id-cursor";
import {
  MediaStorageObjectNotFoundError,
  MediaStorageObjectTooLargeError,
  type MediaObjectStorage,
  type StoredObject,
} from "@/server/media/media-object-storage";
import { buildFamilyExportManifest, resolveFamilyMediaFilePath } from "./family-export-manifest";
import { loadFamilyExportSnapshot } from "./family-export-snapshot";
import {
  bytesToSafeNumberOrNull,
  createQueuedExportJob,
  exportActorRoleSummary,
  expireOverdueExportsForActor,
} from "./export-job-helpers";
import { createFamilyExportArtifactKey } from "./export-storage-keys";
import { buildStoredZip, type ZipEntry } from "./export-zip";
import {
  toExportJobView,
  type ExportDownloadResult,
  type ExportJobView,
  type ExportListData,
} from "./me-exports";

class FamilyExportArtifactTooLargeError extends Error {
  constructor() {
    super("Family export artifact exceeds configured limit");
    this.name = "FamilyExportArtifactTooLargeError";
  }
}

/** FO with export.family capability (or active platform Super Admin). */
export async function requireFamilyExportAccess(
  db: DbClient,
  actor: User,
  familyId: string,
): Promise<{ familyId: string }> {
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  const access = await requireFamilyMemberOrSuperAdmin(db, actor, familyId);
  if (access.isSuperAdmin) return { familyId: access.family.id };
  if (!access.membership?.roles.includes("family_owner")) throw forbiddenError();
  const allowed = await actorHasCapability({
    db,
    familyId,
    userId: actor.id,
    capability: "export.family",
  });
  if (!allowed) throw forbiddenError();
  return { familyId: access.family.id };
}

export async function createFamilyExportJob(params: {
  db: PrismaClient;
  storage: MediaObjectStorage;
  actor: User;
  familyId: string;
  requestId: string;
  now?: Date;
}): Promise<ExportJobView> {
  const { db, storage, actor, familyId, requestId } = params;
  const now = params.now ?? new Date();
  await requireFamilyExportAccess(db, actor, familyId);
  const job = await createQueuedExportJob({
    db,
    actor,
    kind: "family",
    format: "zip",
    familyId,
    requestId,
    now,
  });
  return generateFamilyExportArtifact({ db, storage, actor, familyId, job, requestId, now });
}

async function generateFamilyExportArtifact(params: {
  db: PrismaClient;
  storage: MediaObjectStorage;
  actor: User;
  familyId: string;
  job: ExportJob;
  requestId: string;
  now: Date;
}): Promise<ExportJobView> {
  const { db, storage, actor, familyId, job, requestId, now } = params;
  try {
    const { snapshot, digest } = await loadFamilyExportSnapshot(db, { actor, familyId });
    if (snapshot.media.length > EXPORT_MAX_MEDIA_FILES) {
      throw new FamilyExportArtifactTooLargeError();
    }
    const mediaEntries: ZipEntry[] = [];
    const includedMedia: Array<{ media: (typeof snapshot.media)[number]; filePath: string }> = [];
    let mediaBytes = 0;
    for (const media of snapshot.media) {
      let object: StoredObject;
      try {
        object = await storage.getObject({
          key: media.storageKey,
          maxBytes: EXPORT_MAX_ARTIFACT_BYTES,
        });
      } catch (error) {
        if (
          error instanceof MediaStorageObjectNotFoundError ||
          error instanceof MediaStorageObjectTooLargeError
        ) {
          continue;
        }
        throw error;
      }
      mediaBytes += object.body.byteLength;
      if (mediaBytes > EXPORT_MAX_ARTIFACT_BYTES) {
        throw new FamilyExportArtifactTooLargeError();
      }
      const filePath = resolveFamilyMediaFilePath(media);
      mediaEntries.push({ path: filePath, data: object.body });
      includedMedia.push({ media, filePath });
    }
    const manifest = buildFamilyExportManifest({
      exportId: job.id,
      familyId,
      generatedAt: now.toISOString(),
      expiresAt: job.expiresAt.toISOString(),
      snapshot,
      includedMedia,
    });
    const manifestBytes = new TextEncoder().encode(JSON.stringify(manifest, null, 2));
    if (manifestBytes.byteLength + mediaBytes > EXPORT_MAX_ARTIFACT_BYTES) {
      throw new FamilyExportArtifactTooLargeError();
    }
    mediaEntries.sort((left, right) => left.path.localeCompare(right.path));
    const zipBytes = buildStoredZip([
      { path: "manifest.json", data: manifestBytes },
      ...mediaEntries,
    ]);
    if (zipBytes.byteLength > EXPORT_MAX_ARTIFACT_BYTES) {
      throw new FamilyExportArtifactTooLargeError();
    }
    const artifactKey = createFamilyExportArtifactKey({ familyId, exportId: job.id });
    const artifactSha256 = createHash("sha256").update(zipBytes).digest("hex");
    await storage.putObject({
      key: artifactKey,
      body: zipBytes,
      contentType: EXPORT_ZIP_MIME_TYPE,
    });
    const updated = await db.exportJob.update({
      where: { id: job.id },
      data: {
        status: "ready",
        artifactKey,
        artifactBytes: BigInt(zipBytes.byteLength),
        artifactSha256,
        sourceDigest: digest,
        errorCode: null,
        updatedAt: new Date(),
      },
    });
    return toExportJobView(updated);
  } catch (error) {
    const errorCode =
      error instanceof FamilyExportArtifactTooLargeError
        ? EXPORT_FAILURE_CODES.tooLarge
        : EXPORT_FAILURE_CODES.failed;
    const failedAt = new Date();
    const failed = await db.exportJob
      .update({
        where: { id: job.id },
        data: { status: "failed", errorCode, updatedAt: failedAt },
      })
      .catch(() => null);
    await writeAuditEvent(db, {
      action: EXPORT_AUDIT_ACTIONS.failed,
      actorUserId: actor.id,
      actorRoleSummary: exportActorRoleSummary(actor),
      familyId,
      targetType: "export_job",
      targetId: job.id,
      outcome: "failed",
      reason: errorCode,
      requestId,
      changeSummary: { kind: "family", format: "zip", errorCode },
    }).catch(() => undefined);
    return toExportJobView(
      failed ?? {
        ...job,
        status: "failed",
        errorCode,
        updatedAt: failedAt,
      },
    );
  }
}

export async function listFamilyExports(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  query: ListFamilyExportsQuery;
  requestId: string;
  now?: Date;
}): Promise<ExportListData> {
  const { db, actor, query, requestId } = params;
  const now = params.now ?? new Date();
  const access = await requireFamilyExportAccess(db, actor, params.familyId);
  await expireOverdueExportsForActor(db, { actorUserId: actor.id, requestId, now });
  const limit = query.limit ?? EXPORT_LIST_DEFAULT_LIMIT;
  const cursorScope = `family-exports:${actor.id}:${access.familyId}`;
  const cursor = query.cursor ? decodeTimeIdCursor(cursorScope, query.cursor) : null;
  const rows = await db.exportJob.findMany({
    where: {
      actorUserId: actor.id,
      familyId: access.familyId,
      kind: "family",
      ...(cursor
        ? {
            OR: [
              { createdAt: { lt: cursor.createdAt } },
              { createdAt: cursor.createdAt, id: { lt: cursor.id } },
            ],
          }
        : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
  });
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const last = page[page.length - 1];
  return {
    exports: page.map(toExportJobView),
    pageInfo: {
      nextCursor:
        hasMore && last
          ? encodeTimeIdCursor(cursorScope, { createdAt: last.createdAt, id: last.id })
          : null,
      hasMore,
    },
  };
}

export async function getFamilyExport(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  exportId: string;
  requestId: string;
  now?: Date;
}): Promise<ExportJobView> {
  const { db, actor, familyId, exportId, requestId } = params;
  const now = params.now ?? new Date();
  if (!isUuid(familyId) || !isUuid(exportId)) throw notFoundOrNoAccessError();
  await requireFamilyExportAccess(db, actor, familyId);
  await expireOverdueExportsForActor(db, { actorUserId: actor.id, requestId, now });
  const row = await db.exportJob.findFirst({
    where: { id: exportId, actorUserId: actor.id, familyId, kind: "family" },
  });
  if (!row) throw notFoundOrNoAccessError();
  return toExportJobView(row);
}

export async function downloadFamilyExport(params: {
  db: PrismaClient;
  storage: MediaObjectStorage;
  actor: User;
  familyId: string;
  exportId: string;
  requestId: string;
  now?: Date;
}): Promise<ExportDownloadResult> {
  const { db, storage, actor, familyId, exportId, requestId } = params;
  const now = params.now ?? new Date();
  if (!isUuid(familyId) || !isUuid(exportId)) throw notFoundOrNoAccessError();
  try {
    await requireFamilyExportAccess(db, actor, familyId);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
      const owned = await db.exportJob.findFirst({
        where: { id: exportId, actorUserId: actor.id, familyId, kind: "family" },
        select: { id: true },
      });
      if (owned) {
        await writeAuditEvent(db, {
          action: EXPORT_AUDIT_ACTIONS.deny,
          actorUserId: actor.id,
          actorRoleSummary: exportActorRoleSummary(actor),
          familyId,
          targetType: "export_job",
          targetId: exportId,
          outcome: "denied",
          reason: "access_revoked",
          requestId,
          changeSummary: { reason: "access_revoked" },
        });
      }
    }
    throw error;
  }
  await expireOverdueExportsForActor(db, { actorUserId: actor.id, requestId, now, storage });
  const row = await db.exportJob.findFirst({
    where: { id: exportId, actorUserId: actor.id, familyId, kind: "family" },
  });
  if (!row) throw notFoundOrNoAccessError();
  const jobId = row.id;
  const jobKind = row.kind;
  const jobFormat = row.format;

  async function auditDeny(reason: string): Promise<void> {
    await writeAuditEvent(db, {
      action: EXPORT_AUDIT_ACTIONS.deny,
      actorUserId: actor.id,
      actorRoleSummary: exportActorRoleSummary(actor),
      familyId,
      targetType: "export_job",
      targetId: jobId,
      outcome: "denied",
      reason,
      requestId,
      changeSummary: { kind: jobKind, format: jobFormat, reason },
    });
  }

  if (row.invalidatedAt || row.invalidationReason) {
    await auditDeny("invalidated");
    throw exportInvalidatedError();
  }
  if (row.status === "expired") {
    await auditDeny("expired");
    throw exportExpiredError();
  }
  if (row.status !== "ready") {
    await auditDeny(row.status === "failed" ? "failed" : "not_ready");
    throw exportNotReadyError();
  }

  const { digest } = await loadFamilyExportSnapshot(db, { actor, familyId });
  if (!row.sourceDigest || digest !== row.sourceDigest) {
    const invalidated = await db.$transaction(async (tx) => {
      const updated = await tx.exportJob.updateMany({
        where: {
          id: row.id,
          actorUserId: actor.id,
          status: "ready",
          invalidatedAt: null,
        },
        data: {
          status: "expired",
          invalidatedAt: now,
          invalidationReason: "source_changed",
          updatedAt: now,
        },
      });
      if (updated.count !== 1) return false;
      await writeAuditEvent(tx, {
        action: EXPORT_AUDIT_ACTIONS.invalidate,
        actorUserId: actor.id,
        actorRoleSummary: exportActorRoleSummary(actor),
        familyId,
        targetType: "export_job",
        targetId: row.id,
        outcome: "success",
        reason: "source_changed",
        requestId,
        changeSummary: {
          kind: row.kind,
          format: row.format,
          reason: "source_changed",
          previousStatus: "ready",
        },
      });
      return true;
    }, DB_TRANSACTION_OPTIONS);
    if (invalidated && row.artifactKey) {
      const artifactKey = row.artifactKey;
      await storage
        .deleteObject({ key: artifactKey })
        .then(async () => {
          await db.exportJob.updateMany({
            where: { id: row.id, artifactKey },
            data: { artifactKey: null, artifactBytes: null, updatedAt: now },
          });
        })
        .catch(() => undefined);
    }
    if (!invalidated) await auditDeny("source_changed");
    throw exportInvalidatedError();
  }

  if (!row.artifactKey) {
    await auditDeny("artifact_missing");
    throw exportNotReadyError();
  }
  let object: StoredObject;
  try {
    object = await storage.getObject({
      key: row.artifactKey,
      maxBytes: EXPORT_MAX_ARTIFACT_BYTES,
    });
  } catch (error) {
    await auditDeny("artifact_unavailable");
    if (error instanceof MediaStorageObjectNotFoundError) throw exportNotReadyError();
    throw serviceUnavailableError();
  }
  const actualSha = createHash("sha256").update(object.body).digest("hex");
  const expectedBytes = bytesToSafeNumberOrNull(row.artifactBytes);
  if (
    expectedBytes !== object.body.byteLength ||
    !row.artifactSha256 ||
    actualSha !== row.artifactSha256
  ) {
    await auditDeny("artifact_integrity");
    throw stateConflictError("ไฟล์ส่งออกไม่สมบูรณ์ กรุณาสร้างใหม่");
  }
  await writeAuditEvent(db, {
    action: EXPORT_AUDIT_ACTIONS.download,
    actorUserId: actor.id,
    actorRoleSummary: exportActorRoleSummary(actor),
    familyId,
    targetType: "export_job",
    targetId: row.id,
    outcome: "success",
    requestId,
    changeSummary: {
      kind: row.kind,
      format: row.format,
      fileSize: object.body.byteLength,
    },
  });
  return {
    bytes: object.body,
    contentType: EXPORT_ZIP_MIME_TYPE,
    filename: `our-roots-family-export-${row.id}.zip`,
    fileSize: object.body.byteLength,
  };
}
