import { randomUUID } from "node:crypto";
import type { ExportJob, Prisma, PrismaClient, User } from "@/generated/prisma/client";
import {
  EXPORT_ACTIVE_STATUSES,
  EXPORT_ARTIFACT_TTL_MS,
  EXPORT_AUDIT_ACTIONS,
  type ExportFormat,
  type ExportKind,
} from "@/domain/constants/exports";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import type { DbClient } from "@/server/families/family-access";
import { exportAlreadyActiveError } from "@/server/http/api-errors";
import type { MediaObjectStorage } from "@/server/media/media-object-storage";

export function bytesToSafeNumberOrNull(value: bigint | null): number | null {
  if (value === null) return null;
  if (value < 0n || value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("Export artifact byte value out of safe range");
  }
  return Number(value);
}

export function exportActorRoleSummary(actor: Pick<User, "platformRole">): string {
  return actor.platformRole === "platform_super_admin" ? "platform_super_admin" : "user";
}

export async function expireOverdueExportsForActor(
  db: DbClient,
  params: {
    actorUserId: string;
    requestId: string;
    now: Date;
    storage?: MediaObjectStorage;
  },
): Promise<void> {
  const overdue = await db.exportJob.findMany({
    where: {
      actorUserId: params.actorUserId,
      status: { in: [...EXPORT_ACTIVE_STATUSES] },
      expiresAt: { lte: params.now },
    },
    select: {
      id: true,
      kind: true,
      format: true,
      status: true,
      familyId: true,
      artifactKey: true,
    },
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
    let artifactDeleted = false;
    if (row.artifactKey && params.storage) {
      try {
        await params.storage.deleteObject({ key: row.artifactKey });
        await db.exportJob.updateMany({
          where: { id: row.id, artifactKey: row.artifactKey },
          data: { artifactKey: null, artifactBytes: null, updatedAt: params.now },
        });
        artifactDeleted = true;
      } catch {
        artifactDeleted = false;
      }
    }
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
        artifactDeleted,
      },
    });
  }
}

/** Creates one pending export job per actor across all export kinds (S10 slot). */
export async function createQueuedExportJob(params: {
  db: PrismaClient;
  actor: User;
  kind: ExportKind;
  format: ExportFormat;
  familyId: string | null;
  requestId: string;
  now: Date;
  options?: Prisma.InputJsonValue;
}): Promise<ExportJob> {
  const { db, actor, kind, format, familyId, requestId, now } = params;
  const expiresAt = new Date(now.getTime() + EXPORT_ARTIFACT_TTL_MS);
  const jobId = randomUUID();
  return db.$transaction(async (tx) => {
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
        familyId,
        kind,
        format,
        status: "pending",
        expiresAt,
        createdAt: now,
        updatedAt: now,
        ...(params.options !== undefined ? { options: params.options } : {}),
      },
    });
    await writeAuditEvent(tx, {
      action: EXPORT_AUDIT_ACTIONS.create,
      actorUserId: actor.id,
      actorRoleSummary: exportActorRoleSummary(actor),
      familyId,
      targetType: "export_job",
      targetId: created.id,
      outcome: "success",
      requestId,
      changeSummary: {
        kind,
        format,
        status: "pending",
        expiresAt: expiresAt.toISOString(),
      },
    });
    return created;
  }, DB_TRANSACTION_OPTIONS);
}
