import type { PrismaClient, User } from "@/generated/prisma/client";
import type { IssueCreationGrantInput } from "@/domain/schemas/creation-grant";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import {
  notFoundOrNoAccessError,
  revisionConflictError,
  stateConflictError,
} from "@/server/http/api-errors";
import { requireFamilyManager, type DbClient } from "./family-access";

export type CreationGrantStatusWire = "unused" | "used" | "revoked";

export type CreationGrantView = {
  grantId: string;
  issuedByUserId: string;
  issuedToUserId: string;
  status: CreationGrantStatusWire;
  usedByFamilyId: string | null;
  createdAt: string;
  consumedAt: string | null;
  revokedAt: string | null;
};

export type FamilyIssuedCreationGrantView = {
  grantId: string;
  issuedToUserId: string;
  issuedToUsername: string | null;
  status: CreationGrantStatusWire;
  createdAt: string;
  consumedAt: string | null;
  revokedAt: string | null;
};

function toWireStatus(status: "active" | "consumed" | "revoked"): CreationGrantStatusWire {
  if (status === "active") return "unused";
  if (status === "consumed") return "used";
  return "revoked";
}

/**
 * Lists creation grants issued from one Family for its managers (owner/SA).
 * Read-only metadata only: no secrets; projection includes recipient username.
 */
export async function listFamilyCreationGrants(params: {
  actor: User;
  db: DbClient;
  familyId: string;
}): Promise<{ grants: FamilyIssuedCreationGrantView[] }> {
  const { actor, db, familyId } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  await requireFamilyManager(db, actor, familyId);
  const grants = await db.creationGrant.findMany({
    where: { familyId },
    select: {
      id: true,
      issuedToUserId: true,
      issuedTo: { select: { username: true } },
      status: true,
      createdAt: true,
      consumedAt: true,
      revokedAt: true,
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 100,
  });
  return {
    grants: grants.map((grant) => ({
      grantId: grant.id,
      issuedToUserId: grant.issuedToUserId ?? "",
      issuedToUsername: grant.issuedTo?.username ?? null,
      status: toWireStatus(grant.status),
      createdAt: grant.createdAt.toISOString(),
      consumedAt: grant.consumedAt?.toISOString() ?? null,
      revokedAt: grant.revokedAt?.toISOString() ?? null,
    })),
  };
}

export async function listOwnCreationGrants(params: {
  actor: User;
  db: DbClient;
}): Promise<{ grants: CreationGrantView[] }> {
  const { actor, db } = params;
  const grants = await db.creationGrant.findMany({
    where: { issuedToUserId: actor.id },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });

  const consumedIds = grants
    .filter((grant) => grant.status === "consumed")
    .map((grant) => grant.id);
  const usedByGrantId = new Map<string, string>();
  if (consumedIds.length > 0) {
    const auditRows = await db.auditEvent.findMany({
      where: {
        action: "creation_grant_use",
        targetType: "creation_grant",
        targetId: { in: consumedIds },
      },
      orderBy: { occurredAt: "desc" },
      select: { targetId: true, changeSummary: true },
    });
    for (const row of auditRows) {
      if (usedByGrantId.has(row.targetId)) continue;
      const summary = row.changeSummary as { usedByFamilyId?: unknown } | null;
      if (summary && typeof summary.usedByFamilyId === "string") {
        usedByGrantId.set(row.targetId, summary.usedByFamilyId);
      }
    }
  }

  return {
    grants: grants.map((grant) => ({
      grantId: grant.id,
      issuedByUserId: grant.issuedByUserId,
      issuedToUserId: grant.issuedToUserId ?? actor.id,
      status: toWireStatus(grant.status),
      usedByFamilyId: usedByGrantId.get(grant.id) ?? null,
      createdAt: grant.createdAt.toISOString(),
      consumedAt: grant.consumedAt?.toISOString() ?? null,
      revokedAt: grant.revokedAt?.toISOString() ?? null,
    })),
  };
}

export async function issueCreationGrant(params: {
  actor: User;
  familyId: string;
  input: IssueCreationGrantInput;
  requestId: string;
  db: PrismaClient;
}): Promise<{
  grantId: string;
  issuedByUserId: string;
  issuedToUserId: string;
  status: "unused";
  createdAt: string;
}> {
  const { actor, familyId, input, requestId, db } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();

  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `family-auth:${familyId}`);
    const { family } = await requireFamilyManager(tx, actor, familyId);

    const target = input.userId
      ? await tx.user.findUnique({ where: { id: input.userId } })
      : await tx.user.findUnique({ where: { username: input.username } });

    if (!target || target.status !== "active") {
      throw notFoundOrNoAccessError();
    }

    const grant = await tx.creationGrant.create({
      data: {
        issuedByUserId: actor.id,
        issuedToUserId: target.id,
        familyId,
        status: "active",
      },
    });
    const updatedFamily = await tx.family.update({
      where: { id: familyId },
      data: { authorizationRevision: { increment: 1 } },
      select: { authorizationRevision: true },
    });

    await writeAuditEvent(tx, {
      action: "creation_grant_issue",
      actorUserId: actor.id,
      actorRoleSummary:
        actor.platformRole === "platform_super_admin" ? "platform_super_admin" : "family_owner",
      familyId,
      targetType: "creation_grant",
      targetId: grant.id,
      outcome: "success",
      requestId,
      changeSummary: {
        grantId: grant.id,
        issuedToUserId: target.id,
        sourceFamilyId: familyId,
        authorizationRevisionBefore: family.authorizationRevision,
        authorizationRevisionAfter: updatedFamily.authorizationRevision,
      },
    });

    return {
      grantId: grant.id,
      issuedByUserId: actor.id,
      issuedToUserId: target.id,
      status: "unused",
      createdAt: grant.createdAt.toISOString(),
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function revokeCreationGrant(params: {
  actor: User;
  familyId: string;
  grantId: string;
  requestId: string;
  db: PrismaClient;
}): Promise<void> {
  const { actor, familyId, grantId, requestId, db } = params;
  if (!isUuid(familyId) || !isUuid(grantId)) throw notFoundOrNoAccessError();
  const now = new Date();

  await db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `family-auth:${familyId}`);
    const { family } = await requireFamilyManager(tx, actor, familyId);

    const grant = await tx.creationGrant.findUnique({ where: { id: grantId } });
    if (!grant || grant.familyId !== familyId) throw notFoundOrNoAccessError();
    if (grant.status !== "active") {
      throw stateConflictError("สิทธิ์สร้างครอบครัวนี้ถูกใช้หรือเพิกถอนแล้ว");
    }

    const revoked = await tx.creationGrant.updateMany({
      where: { id: grant.id, status: "active" },
      data: { status: "revoked", revokedAt: now },
    });
    if (revoked.count !== 1) throw revisionConflictError();

    const updatedFamily = await tx.family.update({
      where: { id: familyId },
      data: { authorizationRevision: { increment: 1 } },
      select: { authorizationRevision: true },
    });

    await writeAuditEvent(tx, {
      action: "creation_grant_revoke",
      actorUserId: actor.id,
      actorRoleSummary:
        actor.platformRole === "platform_super_admin" ? "platform_super_admin" : "family_owner",
      familyId,
      targetType: "creation_grant",
      targetId: grant.id,
      outcome: "success",
      requestId,
      changeSummary: {
        grantId: grant.id,
        issuedToUserId: grant.issuedToUserId,
        sourceFamilyId: familyId,
        authorizationRevisionBefore: family.authorizationRevision,
        authorizationRevisionAfter: updatedFamily.authorizationRevision,
      },
    });
  }, DB_TRANSACTION_OPTIONS);
}
