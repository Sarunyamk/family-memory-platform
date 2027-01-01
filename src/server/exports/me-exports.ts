import { createHash, randomUUID } from "node:crypto";
import type { ExportJob, PrismaClient, User } from "@/generated/prisma/client";
import {
  EXPORT_ACTIVE_STATUSES,
  EXPORT_ARTIFACT_TTL_MS,
  EXPORT_AUDIT_ACTIONS,
  EXPORT_FAILURE_CODES,
  EXPORT_LIST_DEFAULT_LIMIT,
  EXPORT_MAX_ARTIFACT_BYTES,
  EXPORT_MAX_MEDIA_FILES,
  EXPORT_ZIP_MIME_TYPE,
  type ExportFormat,
  type ExportKind,
  type ExportStatus,
} from "@/domain/constants/exports";
import type { ListMyExportsQuery } from "@/domain/schemas/exports";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import type { DbClient } from "@/server/families/family-access";
import {
  exportAlreadyActiveError,
  exportExpiredError,
  exportInvalidatedError,
  exportNotReadyError,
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
import { createUserExportArtifactKey } from "./export-storage-keys";
import { buildStoredZip, type ZipEntry } from "./export-zip";
import { buildUserExportManifest, resolveMediaFileExtension } from "./me-export-manifest";
import { loadUserExportSnapshot } from "./me-export-snapshot";

export type ExportJobView = {
  exportId: string;
  kind: ExportKind;
  format: ExportFormat;
  status: ExportStatus;
  familyId: string | null;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  fileSize: number | null;
  invalidatedAt: string | null;
  invalidationReason: string | null;
  errorCode: string | null;
};

export type ExportListData = {
  exports: ExportJobView[];
  pageInfo: { nextCursor: string | null; hasMore: boolean };
};

export type ExportDownloadResult = {
  bytes: Uint8Array;
  contentType: string;
  filename: string;
  fileSize: number;
};

class ExportArtifactTooLargeError extends Error {
  constructor() {
    super("Export artifact exceeds configured limit");
    this.name = "ExportArtifactTooLargeError";
  }
}

function bytesToSafeNumberOrNull(value: bigint | null): number | null {
  if (value === null) return null;
  if (value < 0n || value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("Export artifact byte value out of safe range");
  }
  return Number(value);
}

function exportActorRoleSummary(actor: Pick<User, "platformRole">): string {
  return actor.platformRole === "platform_super_admin" ? "platform_super_admin" : "user";
}

export function toExportJobView(row: ExportJob): ExportJobView {
  return {
    exportId: row.id,
    kind: row.kind as ExportKind,
    format: row.format as ExportFormat,
    status: row.status as ExportStatus,
    familyId: row.familyId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
    fileSize: bytesToSafeNumberOrNull(row.artifactBytes),
    invalidatedAt: row.invalidatedAt ? row.invalidatedAt.toISOString() : null,
    invalidationReason: row.invalidationReason,
    errorCode: row.errorCode,
  };
}

async function expireOverdueExportsForActor(
  db: DbClient,
  params: { actorUserId: string; requestId: string; now: Date },
): Promise<void> {
  const overdue = await db.exportJob.findMany({
    where: {
      actorUserId: params.actorUserId,
      status: { in: [...EXPORT_ACTIVE_STATUSES] },
      expiresAt: { lte: params.now },
    },
    select: { id: true, kind: true, format: true, status: true, familyId: true },
  });
  for (const row of overdue) {
    const updated = await db.exportJob.updateMany({
      where: {
        id: row.id,
        actorUserId: params.actorUserId,
        status: row.status,
        expiresAt: { lte: params.now },
      },
      data: { status: "expired", updatedAt: params.now },
    });
    if (updated.count !== 1) continue;
    await writeAuditEvent(db, {
      action: EXPORT_AUDIT_ACTIONS.expire,
      actorUserId: null,
      actorRoleSummary: "system",
      familyId: row.familyId,
      targetType: "export_job",
      targetId: row.id,
      outcome: "success",
      requestId: params.requestId,
      changeSummary: {
        kind: row.kind,
        format: row.format,
        previousStatus: row.status,
        expiredAt: params.now.toISOString(),
      },
    });
  }
}

export async function createUserExportJob(params: {
  db: PrismaClient;
  storage: MediaObjectStorage;
  actor: User;
  requestId: string;
  now?: Date;
}): Promise<ExportJobView> {
  const { db, storage, actor, requestId } = params;
  const now = params.now ?? new Date();
  const expiresAt = new Date(now.getTime() + EXPORT_ARTIFACT_TTL_MS);
  const jobId = randomUUID();
  const job = await db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `exports:actor:${actor.id}`);
    await expireOverdueExportsForActor(tx, { actorUserId: actor.id, requestId, now });
    const active = await tx.exportJob.findFirst({
      where: { actorUserId: actor.id, status: { in: [...EXPORT_ACTIVE_STATUSES] } },
      select: { id: true },
    });
    if (active) throw exportAlreadyActiveError();
    const created = await tx.exportJob.create({
      data: {
        id: jobId,
        actorUserId: actor.id,
        kind: "user",
        format: "zip",
        status: "pending",
        expiresAt,
        createdAt: now,
        updatedAt: now,
      },
    });
    await writeAuditEvent(tx, {
      action: EXPORT_AUDIT_ACTIONS.create,
      actorUserId: actor.id,
      actorRoleSummary: exportActorRoleSummary(actor),
      familyId: null,
      targetType: "export_job",
      targetId: created.id,
      outcome: "success",
      requestId,
      changeSummary: {
        kind: "user",
        format: "zip",
        status: "pending",
        expiresAt: expiresAt.toISOString(),
      },
    });
    return created;
  }, DB_TRANSACTION_OPTIONS);
  return generateUserExportArtifact({ db, storage, actor, job, requestId, now });
}

async function generateUserExportArtifact(params: {
  db: PrismaClient;
  storage: MediaObjectStorage;
  actor: User;
  job: ExportJob;
  requestId: string;
  now: Date;
}): Promise<ExportJobView> {
  const { db, storage, actor, job, requestId, now } = params;
  try {
    const { snapshot, digest } = await loadUserExportSnapshot(db, actor.id);
    if (snapshot.media.length > EXPORT_MAX_MEDIA_FILES) throw new ExportArtifactTooLargeError();
    const mediaEntries: ZipEntry[] = [];
    const includedMedia: Array<{
      media: (typeof snapshot.media)[number];
      filePath: string;
    }> = [];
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
      if (mediaBytes > EXPORT_MAX_ARTIFACT_BYTES) throw new ExportArtifactTooLargeError();
      const filePath = `media/${media.mediaId}.${resolveMediaFileExtension(media.mimeType)}`;
      mediaEntries.push({ path: filePath, data: object.body });
      includedMedia.push({ media, filePath });
    }
    const manifest = buildUserExportManifest({
      exportId: job.id,
      generatedAt: now.toISOString(),
      expiresAt: job.expiresAt.toISOString(),
      snapshot,
      includedMedia,
    });
    const manifestBytes = new TextEncoder().encode(JSON.stringify(manifest, null, 2));
    if (manifestBytes.byteLength + mediaBytes > EXPORT_MAX_ARTIFACT_BYTES) {
      throw new ExportArtifactTooLargeError();
    }
    mediaEntries.sort((left, right) => left.path.localeCompare(right.path));
    const zipBytes = buildStoredZip([
      { path: "manifest.json", data: manifestBytes },
      ...mediaEntries,
    ]);
    if (zipBytes.byteLength > EXPORT_MAX_ARTIFACT_BYTES) {
      throw new ExportArtifactTooLargeError();
    }
    const artifactKey = createUserExportArtifactKey({ actorUserId: actor.id, exportId: job.id });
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
      error instanceof ExportArtifactTooLargeError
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
      familyId: null,
      targetType: "export_job",
      targetId: job.id,
      outcome: "failed",
      reason: errorCode,
      requestId,
      changeSummary: { kind: "user", format: "zip", errorCode },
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

export async function listUserExports(params: {
  db: PrismaClient;
  actor: User;
  query: ListMyExportsQuery;
  requestId: string;
  now?: Date;
}): Promise<ExportListData> {
  const { db, actor, query, requestId } = params;
  const now = params.now ?? new Date();
  await expireOverdueExportsForActor(db, { actorUserId: actor.id, requestId, now });
  const limit = query.limit ?? EXPORT_LIST_DEFAULT_LIMIT;
  const cursorScope = "me-exports";
  const cursor = query.cursor ? decodeTimeIdCursor(cursorScope, query.cursor) : null;
  const rows = await db.exportJob.findMany({
    where: {
      actorUserId: actor.id,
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

export async function getUserExport(params: {
  db: PrismaClient;
  actor: User;
  exportId: string;
  requestId: string;
  now?: Date;
}): Promise<ExportJobView> {
  const { db, actor, exportId, requestId } = params;
  const now = params.now ?? new Date();
  if (!isUuid(exportId)) throw notFoundOrNoAccessError();
  await expireOverdueExportsForActor(db, { actorUserId: actor.id, requestId, now });
  const row = await db.exportJob.findFirst({
    where: { id: exportId, actorUserId: actor.id },
  });
  if (!row) throw notFoundOrNoAccessError();
  return toExportJobView(row);
}

export async function downloadUserExport(params: {
  db: PrismaClient;
  storage: MediaObjectStorage;
  actor: User;
  exportId: string;
  requestId: string;
  now?: Date;
}): Promise<ExportDownloadResult> {
  const { db, storage, actor, exportId, requestId } = params;
  const now = params.now ?? new Date();
  if (!isUuid(exportId)) throw notFoundOrNoAccessError();
  await expireOverdueExportsForActor(db, { actorUserId: actor.id, requestId, now });
  const row = await db.exportJob.findFirst({
    where: { id: exportId, actorUserId: actor.id },
  });
  if (!row) throw notFoundOrNoAccessError();
  const jobId = row.id;
  const jobFamilyId = row.familyId;
  const jobKind = row.kind;
  const jobFormat = row.format;

  async function auditDeny(reason: string): Promise<void> {
    await writeAuditEvent(db, {
      action: EXPORT_AUDIT_ACTIONS.deny,
      actorUserId: actor.id,
      actorRoleSummary: exportActorRoleSummary(actor),
      familyId: jobFamilyId,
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

  const { digest } = await loadUserExportSnapshot(db, actor.id);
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
        familyId: row.familyId,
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
      await storage.deleteObject({ key: row.artifactKey }).catch(() => undefined);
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
    familyId: row.familyId,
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
    filename: `our-roots-export-${row.id}.zip`,
    fileSize: object.body.byteLength,
  };
}
