import type { Prisma, PrismaClient, User } from "@/generated/prisma/client";
import type { CapabilityName } from "@/domain/constants/capabilities";
import type {
  DeleteCapabilityOverrideInput,
  ListCapabilityOverridesQuery,
  SetCapabilityOverrideInput,
} from "@/domain/schemas/capability-override";
import { isUuid } from "@/lib/validation/is-uuid";
import { fromPrismaCapability, toPrismaCapability } from "@/server/auth/prisma-capabilities";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { decodeTimeIdCursor, encodeTimeIdCursor } from "@/server/http/time-id-cursor";
import {
  forbiddenError,
  notFoundOrNoAccessError,
  revisionConflictError,
  validationFailedError,
} from "@/server/http/api-errors";
import { isPlatformSuperAdmin, requireFamilyManager, type DbClient } from "./family-access";

export type CapabilityOverrideView = {
  overrideId: string;
  familyId: string;
  userId: string;
  capability: CapabilityName;
  scope: "family" | "group";
  groupId: string | null;
  effect: "allow" | "deny";
  reason: string | null;
  updatedByUserId: string;
  updatedAt: string;
};

function mapOverride(row: {
  id: string;
  familyId: string;
  userId: string;
  capability: Parameters<typeof fromPrismaCapability>[0];
  scope: "family" | "group";
  groupId: string | null;
  effect: "allow" | "deny";
  reason: string | null;
  updatedByUserId: string;
  updatedAt: Date;
}): CapabilityOverrideView {
  return {
    overrideId: row.id,
    familyId: row.familyId,
    userId: row.userId,
    capability: fromPrismaCapability(row.capability),
    scope: row.scope,
    groupId: row.groupId,
    effect: row.effect,
    reason: row.reason,
    updatedByUserId: row.updatedByUserId,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function actorRoleSummary(actor: User): string {
  return isPlatformSuperAdmin(actor) ? "platform_super_admin" : "family_owner";
}

async function authorizeOverrideTarget(params: {
  tx: Prisma.TransactionClient;
  actor: User;
  familyId: string;
  targetUserId: string;
  scope?: "family" | "group";
  groupId?: string | null;
}): Promise<Awaited<ReturnType<typeof requireFamilyManager>>> {
  const { tx, actor, familyId, targetUserId, scope, groupId } = params;
  await acquireTransactionAdvisoryLock(tx, `family-auth:${familyId}`);
  const context = await requireFamilyManager(tx, actor, familyId);

  const targetMembership = await tx.membership.findUnique({
    where: { familyId_userId: { familyId, userId: targetUserId } },
    select: { roles: true },
  });
  if (!targetMembership) throw notFoundOrNoAccessError();

  if (!context.isSuperAdmin && targetMembership.roles.includes("family_owner")) {
    throw forbiddenError();
  }

  if (scope === "group" && groupId) {
    const group = await tx.group.findUnique({
      where: { id: groupId },
      select: { id: true, familyId: true },
    });
    if (!group || group.familyId !== familyId) {
      throw validationFailedError([{ field: "groupId", code: "INVALID_GROUP" }]);
    }
    const targetGroupMembership = await tx.groupMembership.findUnique({
      where: { groupId_userId: { groupId, userId: targetUserId } },
      select: { id: true },
    });
    if (!targetGroupMembership) {
      throw validationFailedError([{ field: "groupId", code: "TARGET_NOT_IN_GROUP" }]);
    }
  }

  return context;
}

export async function setCapabilityOverride(params: {
  actor: User;
  familyId: string;
  targetUserId: string;
  input: SetCapabilityOverrideInput;
  requestId: string;
  db: PrismaClient;
}): Promise<{ override: CapabilityOverrideView; authorizationRevision: number }> {
  const { actor, familyId, targetUserId, input, requestId, db } = params;
  if (!isUuid(familyId) || !isUuid(targetUserId)) throw notFoundOrNoAccessError();

  return db.$transaction(async (tx) => {
    const { family } = await authorizeOverrideTarget({
      tx,
      actor,
      familyId,
      targetUserId,
      scope: input.scope,
      groupId: input.scope === "group" ? (input.groupId ?? null) : null,
    });
    if (family.authorizationRevision !== input.expectedAuthorizationRevision) {
      throw revisionConflictError();
    }

    const scopeKey = input.scope === "family" ? "family" : (input.groupId ?? "");
    const prismaCapability = toPrismaCapability(input.capability);
    const existing = await tx.capabilityOverride.findUnique({
      where: {
        familyId_userId_capability_scopeKey: {
          familyId,
          userId: targetUserId,
          capability: prismaCapability,
          scopeKey,
        },
      },
      select: { id: true, effect: true, groupId: true },
    });

    const override = await tx.capabilityOverride.upsert({
      where: {
        familyId_userId_capability_scopeKey: {
          familyId,
          userId: targetUserId,
          capability: prismaCapability,
          scopeKey,
        },
      },
      create: {
        familyId,
        userId: targetUserId,
        capability: prismaCapability,
        scope: input.scope,
        scopeKey,
        groupId: input.scope === "group" ? (input.groupId ?? null) : null,
        effect: input.effect,
        reason: input.reason ?? null,
        updatedByUserId: actor.id,
      },
      update: {
        effect: input.effect,
        reason: input.reason ?? null,
        updatedByUserId: actor.id,
      },
    });

    const updatedFamily = await tx.family.update({
      where: { id: familyId },
      data: { authorizationRevision: { increment: 1 } },
      select: { authorizationRevision: true },
    });

    await writeAuditEvent(tx, {
      action: "capability_override",
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor),
      familyId,
      groupId: override.groupId,
      targetType: "user",
      targetId: targetUserId,
      outcome: "success",
      reason: input.reason ?? null,
      requestId,
      changeSummary: {
        capability: input.capability,
        scope: input.scope,
        groupId: override.groupId,
        previousEffect: existing?.effect ?? null,
        newEffect: override.effect,
        authorizationRevisionBefore: family.authorizationRevision,
        authorizationRevisionAfter: updatedFamily.authorizationRevision,
      },
    });

    return {
      override: mapOverride(override),
      authorizationRevision: updatedFamily.authorizationRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function deleteCapabilityOverride(params: {
  actor: User;
  familyId: string;
  overrideId: string;
  input: DeleteCapabilityOverrideInput;
  requestId: string;
  db: PrismaClient;
}): Promise<{ removed: true; overrideId: string; authorizationRevision: number }> {
  const { actor, familyId, overrideId, input, requestId, db } = params;
  if (!isUuid(familyId) || !isUuid(overrideId)) throw notFoundOrNoAccessError();

  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `family-auth:${familyId}`);
    const { family, isSuperAdmin } = await requireFamilyManager(tx, actor, familyId);

    const override = await tx.capabilityOverride.findUnique({
      where: { id: overrideId },
    });
    if (!override || override.familyId !== familyId) throw notFoundOrNoAccessError();

    const targetMembership = await tx.membership.findUnique({
      where: { familyId_userId: { familyId, userId: override.userId } },
      select: { roles: true },
    });
    if (!isSuperAdmin) {
      if (!targetMembership) throw notFoundOrNoAccessError();
      if (targetMembership.roles.includes("family_owner")) throw forbiddenError();
    }
    if (family.authorizationRevision !== input.expectedAuthorizationRevision) {
      throw revisionConflictError();
    }

    await tx.capabilityOverride.delete({ where: { id: override.id } });
    const updatedFamily = await tx.family.update({
      where: { id: familyId },
      data: { authorizationRevision: { increment: 1 } },
      select: { authorizationRevision: true },
    });

    await writeAuditEvent(tx, {
      action: "capability_override",
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor),
      familyId,
      groupId: override.groupId,
      targetType: "user",
      targetId: override.userId,
      outcome: "success",
      reason: input.reason ?? null,
      requestId,
      changeSummary: {
        capability: fromPrismaCapability(override.capability),
        scope: override.scope,
        groupId: override.groupId,
        previousEffect: override.effect,
        newEffect: null,
        authorizationRevisionBefore: family.authorizationRevision,
        authorizationRevisionAfter: updatedFamily.authorizationRevision,
      },
    });

    return {
      removed: true,
      overrideId: override.id,
      authorizationRevision: updatedFamily.authorizationRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function listCapabilityOverrides(params: {
  actor: User;
  familyId: string;
  query: ListCapabilityOverridesQuery;
  db: DbClient;
}): Promise<{
  overrides: CapabilityOverrideView[];
  authorizationRevision: number;
  pageInfo: { nextCursor: string | null; hasMore: boolean };
}> {
  const { actor, familyId, query, db } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  const { family, isSuperAdmin } = await requireFamilyManager(db, actor, familyId);
  const limit = query.limit ?? 20;
  const cursorScope = `family-overrides:${familyId}:${query.userId ?? "*"}`;
  const cursor = query.cursor ? decodeTimeIdCursor(cursorScope, query.cursor) : null;

  let hiddenUserIds: string[] = [];
  if (!isSuperAdmin) {
    const owners = await db.membership.findMany({
      where: { familyId, roles: { has: "family_owner" } },
      select: { userId: true },
    });
    hiddenUserIds = owners.map((owner) => owner.userId);
  }

  const rows = await db.capabilityOverride.findMany({
    where: {
      familyId,
      ...(query.userId ? { userId: query.userId } : {}),
      ...(hiddenUserIds.length > 0 ? { userId: { notIn: hiddenUserIds } } : {}),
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
    overrides: page.map(mapOverride),
    authorizationRevision: family.authorizationRevision,
    pageInfo: {
      nextCursor:
        hasMore && last
          ? encodeTimeIdCursor(cursorScope, { createdAt: last.createdAt, id: last.id })
          : null,
      hasMore,
    },
  };
}
