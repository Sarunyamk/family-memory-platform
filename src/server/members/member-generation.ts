import type { PrismaClient, User } from "@/generated/prisma/client";
import { MEMBER_AUDIT_ACTIONS } from "@/domain/constants/members";
import type { SetGenerationModeInput } from "@/domain/schemas/member";
import { computeGenerationStates } from "@/domain/tree/generation";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import {
  confirmRequiredError,
  notFoundOrNoAccessError,
  revisionConflictError,
} from "@/server/http/api-errors";
import { memberActorRoleSummary, requireGraphManagerAccess } from "./member-access";
import { loadActiveFamilyGraph } from "./member-graph";

export type MemberGenerationResult = {
  memberId: string;
  mode: "computed" | "override";
  effectiveGeneration: number;
  computedGeneration: number;
  hasOverride: boolean;
  conflict: boolean;
  treeRevision: number;
};

function computeProspective(
  graph: Awaited<ReturnType<typeof loadActiveFamilyGraph>>,
  overrides: Map<string, number>,
) {
  const memberIds = graph.members.map((member) => member.id);
  const parentEdges = graph.relationships
    .filter((row) => row.kind === "parent_child")
    .map((row) => ({ parentId: row.fromMemberId, childId: row.toMemberId }));
  const partnerEdges = graph.relationships
    .filter((row) => row.kind === "partner")
    .map((row) => ({ memberAId: row.fromMemberId, memberBId: row.toMemberId }));
  return computeGenerationStates({ memberIds, parentEdges, partnerEdges, overrides });
}

export async function setMemberGenerationMode(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
  input: SetGenerationModeInput;
  requestId: string;
}): Promise<MemberGenerationResult> {
  const { db, actor, familyId, memberId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memberId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `tree:${familyId}`);
    const access = await requireGraphManagerAccess(tx, actor, familyId);
    const member = await tx.member.findFirst({
      where: { id: memberId, familyId, deletedAt: null },
    });
    if (!member) throw notFoundOrNoAccessError();
    if (access.family.treeRevision !== input.expectedTreeRevision) {
      throw revisionConflictError();
    }

    const graph = await loadActiveFamilyGraph(tx, familyId);
    const existing = await tx.generationState.findUnique({ where: { memberId } });

    if (input.mode === "override") {
      if (existing?.overrideValue === input.overrideValue) {
        const current = graph.generationStates.get(memberId) ?? {
          effectiveGeneration: input.overrideValue,
          computedGeneration: 1,
          hasOverride: true,
          conflict: false,
        };
        return {
          memberId,
          mode: "override" as const,
          effectiveGeneration: current.effectiveGeneration,
          computedGeneration: current.computedGeneration,
          hasOverride: true,
          conflict: current.conflict,
          treeRevision: access.family.treeRevision,
        };
      }
      const prospectiveOverrides = new Map(graph.overrides);
      prospectiveOverrides.set(memberId, input.overrideValue);
      const prospective = computeProspective(graph, prospectiveOverrides).get(memberId);
      const computedGeneration = prospective?.computedGeneration ?? 1;
      const effectiveGeneration = prospective?.effectiveGeneration ?? input.overrideValue;
      const conflict = prospective?.conflict ?? false;
      if (conflict && !input.confirmConflict) {
        throw confirmRequiredError({
          computedGeneration,
          effectiveGeneration,
          overrideValue: input.overrideValue,
        });
      }
      await tx.generationState.upsert({
        where: { memberId },
        create: { memberId, overrideValue: input.overrideValue },
        update: { overrideValue: input.overrideValue },
      });
      const family = await tx.family.update({
        where: { id: familyId },
        data: { treeRevision: { increment: 1 } },
        select: { treeRevision: true },
      });
      await writeAuditEvent(tx, {
        action: MEMBER_AUDIT_ACTIONS.generationOverride,
        actorUserId: actor.id,
        actorRoleSummary: memberActorRoleSummary(actor, access.membership?.roles),
        familyId,
        targetType: "member",
        targetId: memberId,
        outcome: "success",
        requestId,
        changeSummary: {
          mode: "override",
          previousOverrideValue: existing?.overrideValue ?? null,
          overrideValue: input.overrideValue,
          computedGeneration,
          effectiveGeneration,
          conflict,
          treeRevisionBefore: access.family.treeRevision,
          treeRevisionAfter: family.treeRevision,
        },
      });
      return {
        memberId,
        mode: "override",
        effectiveGeneration,
        computedGeneration,
        hasOverride: true,
        conflict,
        treeRevision: family.treeRevision,
      };
    }

    if (!existing || existing.overrideValue === null) {
      const current = graph.generationStates.get(memberId) ?? {
        effectiveGeneration: 1,
        computedGeneration: 1,
        hasOverride: false,
        conflict: false,
      };
      return {
        memberId,
        mode: "computed" as const,
        effectiveGeneration: current.effectiveGeneration,
        computedGeneration: current.computedGeneration,
        hasOverride: false,
        conflict: false,
        treeRevision: access.family.treeRevision,
      };
    }

    const prospectiveOverrides = new Map(graph.overrides);
    prospectiveOverrides.delete(memberId);
    const prospective = computeProspective(graph, prospectiveOverrides).get(memberId);
    const computedGeneration = prospective?.computedGeneration ?? 1;
    await tx.generationState.delete({ where: { memberId } });
    const family = await tx.family.update({
      where: { id: familyId },
      data: { treeRevision: { increment: 1 } },
      select: { treeRevision: true },
    });
    await writeAuditEvent(tx, {
      action: MEMBER_AUDIT_ACTIONS.generationOverride,
      actorUserId: actor.id,
      actorRoleSummary: memberActorRoleSummary(actor, access.membership?.roles),
      familyId,
      targetType: "member",
      targetId: memberId,
      outcome: "success",
      requestId,
      changeSummary: {
        mode: "computed",
        previousOverrideValue: existing.overrideValue,
        overrideValue: null,
        computedGeneration,
        effectiveGeneration: computedGeneration,
        conflict: false,
        treeRevisionBefore: access.family.treeRevision,
        treeRevisionAfter: family.treeRevision,
      },
    });
    return {
      memberId,
      mode: "computed",
      effectiveGeneration: computedGeneration,
      computedGeneration,
      hasOverride: false,
      conflict: false,
      treeRevision: family.treeRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function assertMemberGenerationReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
}): Promise<void> {
  const { db, actor, familyId, memberId } = params;
  await requireGraphManagerAccess(db, actor, familyId);
  if (!isUuid(memberId)) throw notFoundOrNoAccessError();
  const member = await db.member.findFirst({
    where: { id: memberId, familyId, deletedAt: null },
    select: { id: true },
  });
  if (!member) throw notFoundOrNoAccessError();
}
