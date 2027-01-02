import { createHash } from "node:crypto";
import type { Prisma, PrismaClient, User } from "@/generated/prisma/client";
import { MEDIA_LIMITS } from "@/domain/constants/media";
import { EXPORT_ARTIFACT_TTL_MS, EXPORT_AUDIT_ACTIONS } from "@/domain/constants/exports";
import {
  EXPORT_FAILURE_CODES,
  EXPORT_MAX_ARTIFACT_BYTES,
  EXPORT_PDF_MIME_TYPE,
} from "@/domain/constants/exports";
import type { MemberLifeStatus } from "@/domain/constants/members";
import type { RelationshipKind, RelationshipSubtype } from "@/domain/constants/relationships";
import { TREE_ROOT_SCOPE_KEY_FAMILY, treeRootScopeKeyForGroup } from "@/domain/constants/tree";
import type { TreeExportCreateInput } from "@/domain/schemas/tree";
import { TREE_PDF_CONTENT } from "@/features/tree/constants/tree-pdf-content";
import { formatThaiDigits } from "@/features/tree/utils/format-thai-digits";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { ApiError } from "@/server/http/api-error";
import {
  exportExpiredError,
  exportInvalidatedError,
  exportNotReadyError,
  notFoundOrNoAccessError,
  serviceUnavailableError,
  stateConflictError,
} from "@/server/http/api-errors";
import { isUuid } from "@/lib/validation/is-uuid";
import {
  MediaStorageObjectNotFoundError,
  type MediaObjectStorage,
  type StoredObject,
} from "@/server/media/media-object-storage";
import { loadActiveFamilyGraph, generationForMember } from "@/server/members/member-graph";
import { projectMemberImage, resolveMemberDisplayImage } from "@/server/members/member-projection";
import { requireFamilyReadAccess } from "@/server/members/member-access";
import { computeTreeLayout, type TreeLayoutMetrics } from "@/domain/tree/tree-layout";
import {
  bytesToSafeNumberOrNull,
  createQueuedExportJob,
  exportActorRoleSummary,
  expireOverdueExportsForActor,
} from "./export-job-helpers";
import { createTreeExportArtifactKey } from "./export-storage-keys";
import { toExportJobView, type ExportDownloadResult, type ExportJobView } from "./me-exports";
import { renderTreePdf } from "./tree-pdf";
import type {
  TreePdfImageAsset,
  TreePdfImageMimeType,
  TreePdfMemberImageView,
  TreePdfMemberView,
  TreePdfModel,
  TreePdfRelationshipView,
} from "./tree-pdf-types";

class TreePdfExportTooLargeError extends Error {
  constructor() {
    super("Tree PDF export artifact exceeds configured limit");
    this.name = "TreePdfExportTooLargeError";
  }
}

const TREE_PDF_IMAGE_VARIANT_PRIORITY = ["thumbnail", "preview", "primary"] as const;

function isTreePdfImageMimeType(value: string): value is TreePdfImageMimeType {
  return value === "image/jpeg" || value === "image/png";
}

function resolveTreePdfMemberImage(
  mediaId: string,
  mediaRowsById: ReadonlyMap<
    string,
    {
      id: string;
      revision: number;
      variants: ReadonlyArray<{
        kind: string;
        storageKey: string;
        mimeType: string;
        bytes: number;
      }>;
    }
  >,
): TreePdfMemberImageView | null {
  const media = mediaRowsById.get(mediaId);
  if (!media) return null;
  for (const kind of TREE_PDF_IMAGE_VARIANT_PRIORITY) {
    for (const variant of media.variants) {
      if (variant.kind !== kind) continue;
      if (!isTreePdfImageMimeType(variant.mimeType)) continue;
      if (variant.bytes > MEDIA_LIMITS.maxDerivativeBytes) continue;
      return {
        mediaId: media.id,
        mediaRevision: media.revision,
        storageKey: variant.storageKey,
        mimeType: variant.mimeType,
      };
    }
  }
  return null;
}

async function loadTreePdfImageAssets(params: {
  storage: MediaObjectStorage;
  model: TreePdfModel;
}): Promise<Map<string, TreePdfImageAsset>> {
  const pendingByStorageKey = new Map<
    string,
    { mimeType: TreePdfImageMimeType; memberIds: string[] }
  >();
  for (const member of params.model.members) {
    const image = member.displayImage;
    if (!image) continue;
    const existing = pendingByStorageKey.get(image.storageKey);
    if (existing) {
      existing.memberIds.push(member.memberId);
    } else {
      pendingByStorageKey.set(image.storageKey, {
        mimeType: image.mimeType,
        memberIds: [member.memberId],
      });
    }
  }
  const assetsByMemberId = new Map<string, TreePdfImageAsset>();
  await Promise.all(
    [...pendingByStorageKey.entries()].map(async ([storageKey, pending]) => {
      try {
        const object = await params.storage.getObject({
          key: storageKey,
          maxBytes: MEDIA_LIMITS.maxDerivativeBytes,
        });
        if (object.body.byteLength === 0) return;
        const asset: TreePdfImageAsset = {
          bytes: object.body,
          mimeType: pending.mimeType,
        };
        for (const memberId of pending.memberIds) {
          assetsByMemberId.set(memberId, asset);
        }
      } catch {
        // Missing or unavailable profile images fall back to the placeholder card.
      }
    }),
  );
  return assetsByMemberId;
}

function buildTreePdfSourceDigest(input: {
  familyId: string;
  familyName: string;
  scope: TreeExportCreateInput;
  members: readonly TreePdfMemberView[];
  relationships: readonly TreePdfRelationshipView[];
  layout: TreeLayoutMetrics;
}): string {
  return createHash("sha256")
    .update(
      JSON.stringify({
        familyId: input.familyId,
        familyName: input.familyName,
        scope: {
          scope: input.scope.scope,
          rootContext: input.scope.rootContext ?? null,
          groupContext: input.scope.groupContext ?? null,
          generationFrom: input.scope.generationFrom ?? null,
          generationTo: input.scope.generationTo ?? null,
        },
        members: input.members.map((member) => ({
          memberId: member.memberId,
          nickname: member.nickname,
          alias: member.alias,
          birthYear: member.birthYear,
          birthYearUnknown: member.birthYearUnknown,
          deathYear: member.deathYear,
          lifeStatus: member.lifeStatus,
          effectiveGeneration: member.effectiveGeneration,
          x: member.position.x,
          y: member.position.y,
          displayImage: member.displayImage
            ? {
                mediaId: member.displayImage.mediaId,
                mediaRevision: member.displayImage.mediaRevision,
                storageKey: member.displayImage.storageKey,
                mimeType: member.displayImage.mimeType,
              }
            : null,
        })),
        relationships: input.relationships.map((relationship) => ({
          relationshipId: relationship.relationshipId,
          kind: relationship.kind,
          fromMemberId: relationship.fromMemberId,
          toMemberId: relationship.toMemberId,
          subtype: relationship.subtype,
          roleLabel: relationship.roleLabel,
        })),
        layout: {
          width: input.layout.width,
          height: input.layout.height,
          cardWidth: input.layout.cardWidth,
          cardHeight: input.layout.cardHeight,
          columnGap: input.layout.columnGap,
          rowGap: input.layout.rowGap,
          padding: input.layout.padding,
          rowCount: input.layout.rowCount,
          columnCount: input.layout.columnCount,
        },
      }),
    )
    .digest("hex");
}

function normalizeFilteredLayout(params: {
  layout: TreeLayoutMetrics;
  nodes: ReturnType<typeof computeTreeLayout>["nodes"];
}): {
  nodes: ReturnType<typeof computeTreeLayout>["nodes"];
  layout: TreeLayoutMetrics;
} {
  if (params.nodes.length === 0) {
    return {
      nodes: [],
      layout: {
        ...params.layout,
        width: 0,
        height: 0,
        rowCount: 0,
        columnCount: 0,
      },
    };
  }
  const minRow = Math.min(...params.nodes.map((node) => node.row));
  const maxRow = Math.max(...params.nodes.map((node) => node.row));
  const minColumn = Math.min(...params.nodes.map((node) => node.column));
  const maxColumn = Math.max(...params.nodes.map((node) => node.column));
  const strideX = params.layout.cardWidth + params.layout.columnGap;
  const strideY = params.layout.cardHeight + params.layout.rowGap;
  const columnCount = maxColumn - minColumn + 1;
  const rowCount = maxRow - minRow + 1;
  return {
    nodes: params.nodes.map((node) => ({
      ...node,
      row: node.row - minRow,
      column: node.column - minColumn,
      x: params.layout.padding + (node.column - minColumn) * strideX,
      y: params.layout.padding + (node.row - minRow) * strideY,
    })),
    layout: {
      ...params.layout,
      width:
        params.layout.padding * 2 +
        columnCount * params.layout.cardWidth +
        Math.max(0, columnCount - 1) * params.layout.columnGap,
      height:
        params.layout.padding * 2 +
        rowCount * params.layout.cardHeight +
        Math.max(0, rowCount - 1) * params.layout.rowGap,
      rowCount,
      columnCount,
    },
  };
}

export async function loadTreePdfModelForScope(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  input: TreeExportCreateInput;
  now?: Date;
}): Promise<{ model: TreePdfModel; digest: string }> {
  const { db, actor, familyId, input } = params;
  const now = params.now ?? new Date();
  const access = await requireFamilyReadAccess(db, actor, familyId);
  const graph = await loadActiveFamilyGraph(db, familyId);
  const siblingOrders = await db.siblingOrder.findMany({
    where: { familyId },
    select: { parentSetKey: true, orderedChildMemberIds: true },
  });
  const layoutMembers = graph.members.map((member) => ({
    memberId: member.id,
    createdAt: member.createdAt,
    effectiveGeneration: generationForMember(graph, member.id).effectiveGeneration,
  }));
  const layoutRelationships = graph.relationships.map((relationship) => ({
    relationshipId: relationship.id,
    kind: relationship.kind as RelationshipKind,
    fromMemberId: relationship.fromMemberId,
    toMemberId: relationship.toMemberId,
    subtype: relationship.subtype as RelationshipSubtype,
  }));
  const roleLabelById = new Map(
    graph.relationships.map((relationship) => [relationship.id, relationship.roleLabel ?? null]),
  );

  let rootMemberIds: string[];
  let scopeLabel: string;
  if (input.scope === "branch") {
    const rootContext = input.rootContext ?? "family";
    let scopeKey = TREE_ROOT_SCOPE_KEY_FAMILY;
    let groupName: string | null = null;
    if (rootContext === "group") {
      const group = input.groupContext
        ? await db.group.findFirst({
            where: { id: input.groupContext, familyId },
            select: { id: true, name: true },
          })
        : null;
      if (!group) throw notFoundOrNoAccessError();
      scopeKey = treeRootScopeKeyForGroup(group.id);
      groupName = group.name;
    }
    const rootRow = await db.treeRoot.findUnique({
      where: { familyId_scopeKey: { familyId, scopeKey } },
      select: { rootMemberIds: true },
    });
    rootMemberIds = [
      ...new Set((rootRow?.rootMemberIds ?? []).filter((id) => graph.membersById.has(id))),
    ];
    scopeLabel = groupName
      ? `${TREE_PDF_CONTENT.scopeBranchLabel}: ${groupName}`
      : TREE_PDF_CONTENT.scopeBranchLabel;
  } else if (input.scope === "whole") {
    rootMemberIds = graph.members.map((member) => member.id);
    scopeLabel = TREE_PDF_CONTENT.scopeWholeLabel;
  } else {
    rootMemberIds = graph.members.map((member) => member.id);
    scopeLabel = `${TREE_PDF_CONTENT.scopeGenerationRangeLabel} ${formatThaiDigits(input.generationFrom ?? 0)}–${formatThaiDigits(input.generationTo ?? 0)}`;
  }

  const layoutResult = computeTreeLayout({
    members: layoutMembers,
    relationships: layoutRelationships,
    siblingOrders,
    rootMemberIds,
  });
  let nodes = layoutResult.nodes;
  let relationships = layoutResult.relationships;
  let layout = layoutResult.layout;

  if (input.scope === "generation_range") {
    const from = input.generationFrom ?? 0;
    const to = input.generationTo ?? 0;
    const keptNodes = nodes.filter((node) => {
      const generation = generationForMember(graph, node.memberId).effectiveGeneration;
      return generation >= from && generation <= to;
    });
    const keptIds = new Set(keptNodes.map((node) => node.memberId));
    const keptRelationships = relationships.filter(
      (relationship) =>
        keptIds.has(relationship.fromMemberId) && keptIds.has(relationship.toMemberId),
    );
    const normalized = normalizeFilteredLayout({ layout, nodes: keptNodes });
    nodes = normalized.nodes;
    layout = normalized.layout;
    relationships = keptRelationships;
  }

  const visibleMembers = nodes.flatMap((node) => {
    const member = graph.membersById.get(node.memberId);
    return member ? [member] : [];
  });
  const visibleMediaIds = [
    ...new Set(
      visibleMembers.flatMap((member) => [member.portraitMediaId, member.cardImageMediaId]),
    ),
  ].filter((mediaId): mediaId is string => Boolean(mediaId));
  const mediaRows =
    visibleMediaIds.length === 0
      ? []
      : await db.media.findMany({
          where: { id: { in: visibleMediaIds }, familyId },
          select: {
            id: true,
            status: true,
            visibility: true,
            consentHold: true,
            revision: true,
            variants: {
              where: { kind: { in: [...TREE_PDF_IMAGE_VARIANT_PRIORITY] } },
              select: { kind: true, storageKey: true, mimeType: true, bytes: true },
            },
          },
        });
  const mediaRowsById = new Map(mediaRows.map((row) => [row.id, row]));
  const mediaStateMap = new Map(
    mediaRows.map((row) => [
      row.id,
      {
        id: row.id,
        status: row.status,
        visibility: row.visibility,
        consentHold: row.consentHold,
      },
    ]),
  );
  const members: TreePdfMemberView[] = nodes.flatMap((node) => {
    const member = graph.membersById.get(node.memberId);
    if (!member) return [];
    const portrait = projectMemberImage(member.portraitMediaId, mediaStateMap);
    const cardImage = projectMemberImage(member.cardImageMediaId, mediaStateMap);
    const display = resolveMemberDisplayImage(portrait, cardImage);
    const displayImage =
      display.source === "placeholder" || !display.mediaId
        ? null
        : resolveTreePdfMemberImage(display.mediaId, mediaRowsById);
    return [
      {
        memberId: member.id,
        nickname: member.nickname,
        alias: member.alias,
        birthYear: member.birthYear,
        birthYearUnknown: member.birthYearUnknown,
        deathYear: member.deathYear,
        lifeStatus: member.lifeStatus as MemberLifeStatus,
        effectiveGeneration: generationForMember(graph, member.id).effectiveGeneration,
        position: { x: node.x, y: node.y },
        displayImage,
      },
    ];
  });
  const relationshipViews: TreePdfRelationshipView[] = relationships.map((relationship) => ({
    relationshipId: relationship.relationshipId,
    kind: relationship.kind,
    fromMemberId: relationship.fromMemberId,
    toMemberId: relationship.toMemberId,
    subtype: relationship.subtype,
    roleLabel: roleLabelById.get(relationship.relationshipId) ?? null,
  }));
  const model: TreePdfModel = {
    familyName: access.family.name,
    scopeLabel,
    generatedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + EXPORT_ARTIFACT_TTL_MS).toISOString(),
    members,
    relationships: relationshipViews,
    layout,
  };
  const digest = buildTreePdfSourceDigest({
    familyId,
    familyName: access.family.name,
    scope: input,
    members,
    relationships: relationshipViews,
    layout,
  });
  return { model, digest };
}

export async function createTreePdfExportJob(params: {
  db: PrismaClient;
  storage: MediaObjectStorage;
  actor: User;
  familyId: string;
  input: TreeExportCreateInput;
  requestId: string;
  now?: Date;
}): Promise<ExportJobView> {
  const { db, storage, actor, familyId, input, requestId } = params;
  const now = params.now ?? new Date();
  const { model, digest } = await loadTreePdfModelForScope({
    db,
    actor,
    familyId,
    input,
    now,
  });
  const job = await createQueuedExportJob({
    db,
    actor,
    kind: "tree_pdf",
    format: "pdf",
    familyId,
    requestId,
    now,
    options: input as Prisma.InputJsonValue,
  });
  try {
    const imagesByMemberId = await loadTreePdfImageAssets({ storage, model });
    const pdfBytes = await renderTreePdf(model, { imagesByMemberId });
    if (pdfBytes.byteLength > EXPORT_MAX_ARTIFACT_BYTES) {
      throw new TreePdfExportTooLargeError();
    }
    const artifactKey = createTreeExportArtifactKey({ familyId, exportId: job.id });
    const artifactSha256 = createHash("sha256").update(pdfBytes).digest("hex");
    await storage.putObject({
      key: artifactKey,
      body: pdfBytes,
      contentType: EXPORT_PDF_MIME_TYPE,
    });
    const updated = await db.exportJob.update({
      where: { id: job.id },
      data: {
        status: "ready",
        artifactKey,
        artifactBytes: BigInt(pdfBytes.byteLength),
        artifactSha256,
        sourceDigest: digest,
        errorCode: null,
        updatedAt: new Date(),
      },
    });
    return toExportJobView(updated);
  } catch (error) {
    const errorCode =
      error instanceof TreePdfExportTooLargeError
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
      changeSummary: { kind: "tree_pdf", format: "pdf", errorCode },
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

export async function getTreePdfExport(params: {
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
  await requireFamilyReadAccess(db, actor, familyId);
  await expireOverdueExportsForActor(db, { actorUserId: actor.id, requestId, now });
  const row = await db.exportJob.findFirst({
    where: { id: exportId, actorUserId: actor.id, familyId, kind: "tree_pdf", format: "pdf" },
  });
  if (!row) throw notFoundOrNoAccessError();
  return toExportJobView(row);
}

export async function downloadTreePdfExport(params: {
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
    await requireFamilyReadAccess(db, actor, familyId);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
      const owned = await db.exportJob.findFirst({
        where: { id: exportId, actorUserId: actor.id, familyId, kind: "tree_pdf", format: "pdf" },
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
    where: { id: exportId, actorUserId: actor.id, familyId, kind: "tree_pdf", format: "pdf" },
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
  const input = row.options as TreeExportCreateInput | null;
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    await auditDeny("artifact_missing");
    throw exportNotReadyError();
  }
  let current: { model: TreePdfModel; digest: string };
  try {
    current = await loadTreePdfModelForScope({ db, actor, familyId, input, now });
  } catch (error) {
    if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
      await auditDeny("access_revoked");
    }
    throw error;
  }
  if (!row.sourceDigest || current.digest !== row.sourceDigest) {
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
    changeSummary: { kind: row.kind, format: row.format, fileSize: object.body.byteLength },
  });
  return {
    bytes: object.body,
    contentType: EXPORT_PDF_MIME_TYPE,
    filename: `our-roots-tree-export-${row.id}.pdf`,
    fileSize: object.body.byteLength,
  };
}
