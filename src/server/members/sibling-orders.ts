import type { PrismaClient, User } from "@/generated/prisma/client";
import { MEMBER_AUDIT_ACTIONS } from "@/domain/constants/members";
import type { SetSiblingOrderInput } from "@/domain/schemas/relationship";
import { parseParentSetKey } from "@/domain/tree/sibling-order";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import {
  notFoundOrNoAccessError,
  revisionConflictError,
  stateConflictError,
  validationFailedError,
} from "@/server/http/api-errors";
import { memberActorRoleSummary, requireGraphManagerAccess } from "./member-access";
import { loadActiveFamilyGraph } from "./member-graph";

export type SiblingOrderResult = {
  familyId: string;
  parentSetKey: string;
  orderedChildMemberIds: string[];
  revision: number;
  treeRevision: number;
};

export async function setSiblingOrder(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  parentSetKey: string;
  input: SetSiblingOrderInput;
  requestId: string;
}): Promise<SiblingOrderResult> {
  const { db, actor, familyId, parentSetKey, input, requestId } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  if (!parseParentSetKey(parentSetKey)) {
    throw validationFailedError([{ field: "parentSetKey", code: "INVALID_PARENT_SET_KEY" }]);
  }
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `tree:${familyId}`);
    const access = await requireGraphManagerAccess(tx, actor, familyId);
    if (access.family.treeRevision !== input.expectedTreeRevision) {
      throw revisionConflictError();
    }
    const graph = await loadActiveFamilyGraph(tx, familyId);
    const currentChildren = graph.childrenByParentSetKey.get(parentSetKey);
    if (!currentChildren || currentChildren.size === 0) throw notFoundOrNoAccessError();
    const provided = input.orderedChildMemberIds.map((id) => id.toLowerCase());
    const sameMembers =
      provided.length === currentChildren.size &&
      provided.every((id) => currentChildren.has(id.toLowerCase()));
    if (!sameMembers) {
      throw stateConflictError("รายการลำดับพี่น้องไม่ตรงกับสมาชิกในกลุ่มปัจจุบัน");
    }
    const existing = await tx.siblingOrder.findUnique({
      where: { familyId_parentSetKey: { familyId, parentSetKey } },
    });
    if (
      existing &&
      existing.orderedChildMemberIds.length === provided.length &&
      existing.orderedChildMemberIds.every((id, index) => id === provided[index])
    ) {
      return {
        familyId,
        parentSetKey,
        orderedChildMemberIds: existing.orderedChildMemberIds,
        revision: existing.revision,
        treeRevision: access.family.treeRevision,
      };
    }
    const saved = existing
      ? await tx.siblingOrder.update({
          where: { id: existing.id },
          data: { orderedChildMemberIds: provided, revision: { increment: 1 } },
        })
      : await tx.siblingOrder.create({
          data: {
            familyId,
            parentSetKey,
            orderedChildMemberIds: provided,
            revision: 1,
          },
        });
    const family = await tx.family.update({
      where: { id: familyId },
      data: { treeRevision: { increment: 1 } },
      select: { treeRevision: true },
    });
    await writeAuditEvent(tx, {
      action: MEMBER_AUDIT_ACTIONS.siblingOrderChange,
      actorUserId: actor.id,
      actorRoleSummary: memberActorRoleSummary(actor, access.membership?.roles),
      familyId,
      targetType: "sibling_order",
      targetId: `${familyId}:${parentSetKey}`,
      outcome: "success",
      requestId,
      changeSummary: {
        parentSetKey,
        childCount: provided.length,
        orderRevisionBefore: existing?.revision ?? null,
        orderRevisionAfter: saved.revision,
        treeRevisionBefore: access.family.treeRevision,
        treeRevisionAfter: family.treeRevision,
      },
    });
    return {
      familyId,
      parentSetKey,
      orderedChildMemberIds: saved.orderedChildMemberIds,
      revision: saved.revision,
      treeRevision: family.treeRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function assertSiblingOrderReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
}): Promise<void> {
  await requireGraphManagerAccess(params.db, params.actor, params.familyId);
}
