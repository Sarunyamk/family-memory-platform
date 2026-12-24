import type { Prisma } from "@/generated/prisma/client";
import {
  appendChildToOrderTail,
  buildParentSetKey,
  computeEffectiveChildOrder,
  pruneChildFromOrder,
} from "@/domain/tree/sibling-order";

type Tx = Prisma.TransactionClient;

export async function removeChildFromSiblingOrder(
  tx: Tx,
  familyId: string,
  parentSetKey: string,
  childId: string,
): Promise<void> {
  const row = await tx.siblingOrder.findUnique({
    where: { familyId_parentSetKey: { familyId, parentSetKey } },
  });
  if (!row) return;
  const next = pruneChildFromOrder(row.orderedChildMemberIds, childId);
  if (next.length === row.orderedChildMemberIds.length) return;
  if (next.length === 0) {
    await tx.siblingOrder.delete({ where: { id: row.id } });
    return;
  }
  await tx.siblingOrder.update({
    where: { id: row.id },
    data: { orderedChildMemberIds: next, revision: { increment: 1 } },
  });
}

/**
 * Keeps persisted sibling order aligned with parent-set changes: a child
 * leaving a set is pruned while relative order of remaining siblings stays;
 * a child joining a set is appended at the tail and a snapshot row is created
 * when none exists so future readers see the same deterministic order.
 */
export async function addChildToSiblingOrderTail(
  tx: Tx,
  familyId: string,
  parentSetKey: string,
  childId: string,
): Promise<void> {
  const [parentRows, activeMembers, existingRow] = await Promise.all([
    tx.relationship.findMany({
      where: { familyId, kind: "parent_child", deletedAt: null },
      select: { fromMemberId: true, toMemberId: true },
    }),
    tx.member.findMany({
      where: { familyId, deletedAt: null },
      select: { id: true, createdAt: true },
    }),
    tx.siblingOrder.findUnique({
      where: { familyId_parentSetKey: { familyId, parentSetKey } },
    }),
  ]);

  const memberById = new Map(activeMembers.map((member) => [member.id, member]));
  const parentsByChild = new Map<string, Set<string>>();
  for (const edge of parentRows) {
    if (!memberById.has(edge.toMemberId) || !memberById.has(edge.fromMemberId)) continue;
    const set = parentsByChild.get(edge.toMemberId) ?? new Set<string>();
    set.add(edge.fromMemberId);
    parentsByChild.set(edge.toMemberId, set);
  }
  const currentChildren: Array<{ memberId: string; createdAt: Date }> = [];
  for (const [memberChildId, parents] of parentsByChild) {
    if (parents.size === 0) continue;
    const key = buildParentSetKey([...parents]);
    if (key !== parentSetKey) continue;
    const member = memberById.get(memberChildId);
    if (member) currentChildren.push({ memberId: member.id, createdAt: member.createdAt });
  }
  if (!currentChildren.some((child) => child.memberId === childId)) return;

  if (!existingRow) {
    const order = computeEffectiveChildOrder({ storedOrder: [], currentChildren });
    const withNewChildLast = appendChildToOrderTail(order, childId);
    await tx.siblingOrder.create({
      data: {
        familyId,
        parentSetKey,
        orderedChildMemberIds: withNewChildLast,
        revision: 1,
      },
    });
    return;
  }

  const effective = computeEffectiveChildOrder({
    storedOrder: existingRow.orderedChildMemberIds,
    currentChildren,
  });
  const next = appendChildToOrderTail(effective, childId);
  const unchanged =
    next.length === existingRow.orderedChildMemberIds.length &&
    next.every((id, index) => id === existingRow.orderedChildMemberIds[index]);
  if (unchanged) return;
  await tx.siblingOrder.update({
    where: { id: existingRow.id },
    data: { orderedChildMemberIds: next, revision: { increment: 1 } },
  });
}
