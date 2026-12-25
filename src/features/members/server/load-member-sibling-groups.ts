import type { PrismaClient } from "@/generated/prisma/client";
import {
  buildParentSetKeysByChild,
  computeEffectiveChildOrder,
  parseParentSetKey,
} from "@/domain/tree/sibling-order";
import type { MemberSiblingOrderGroupView, MemberSiblingOrderMember } from "../types";

/**
 * Loads active sibling/child groups (parent sets with 2+ active children) that
 * involve the profile member either as a child or as a parent. Children are
 * returned in the same effective order the tree layout uses.
 */
export async function loadMemberSiblingGroups(params: {
  db: PrismaClient;
  familyId: string;
  memberId: string;
}): Promise<MemberSiblingOrderGroupView[]> {
  const { db, familyId, memberId } = params;
  const [members, parentEdges, storedOrders] = await Promise.all([
    db.member.findMany({
      where: { familyId, deletedAt: null },
      select: { id: true, nickname: true, alias: true, createdAt: true },
    }),
    db.relationship.findMany({
      where: {
        familyId,
        deletedAt: null,
        kind: "parent_child",
        fromMember: { deletedAt: null },
        toMember: { deletedAt: null },
      },
      select: { fromMemberId: true, toMemberId: true },
    }),
    db.siblingOrder.findMany({
      where: { familyId },
      select: { parentSetKey: true, orderedChildMemberIds: true, revision: true },
    }),
  ]);

  const memberById = new Map(members.map((member) => [member.id, member]));
  const activeEdges = parentEdges.filter(
    (edge) => memberById.has(edge.fromMemberId) && memberById.has(edge.toMemberId),
  );
  const parentSetKeyByChild = buildParentSetKeysByChild(
    activeEdges.map((edge) => ({ parentId: edge.fromMemberId, childId: edge.toMemberId })),
  );
  const childrenByParentSet = new Map<string, Array<{ memberId: string; createdAt: Date }>>();
  for (const [childId, parentSetKey] of parentSetKeyByChild) {
    const child = memberById.get(childId);
    if (!child) continue;
    const list = childrenByParentSet.get(parentSetKey) ?? [];
    list.push({ memberId: childId, createdAt: child.createdAt });
    childrenByParentSet.set(parentSetKey, list);
  }
  const storedByParentSet = new Map(storedOrders.map((row) => [row.parentSetKey, row]));

  function toMember(memberIdValue: string): MemberSiblingOrderMember | null {
    const member = memberById.get(memberIdValue);
    return member ? { memberId: member.id, nickname: member.nickname, alias: member.alias } : null;
  }

  const groups: MemberSiblingOrderGroupView[] = [];
  for (const [parentSetKey, children] of childrenByParentSet) {
    if (children.length < 2) continue;
    const parentIds = parseParentSetKey(parentSetKey);
    if (!parentIds) continue;
    const parentMembers = parentIds
      .map(toMember)
      .filter((member): member is MemberSiblingOrderMember => member !== null)
      .sort(
        (a, b) =>
          a.nickname.localeCompare(b.nickname, "th") || a.memberId.localeCompare(b.memberId),
      );
    if (parentMembers.length !== parentIds.length) continue;
    const memberIsChild = children.some((child) => child.memberId === memberId);
    const memberIsParent = parentIds.includes(memberId);
    if (!memberIsChild && !memberIsParent) continue;

    const stored = storedByParentSet.get(parentSetKey);
    const effectiveIds = computeEffectiveChildOrder({
      storedOrder: stored?.orderedChildMemberIds ?? [],
      currentChildren: children,
    });
    const childMembers = effectiveIds
      .map(toMember)
      .filter((member): member is MemberSiblingOrderMember => member !== null);
    groups.push({
      parentSetKey,
      parentMembers,
      childMembers,
      storedRevision: stored?.revision ?? null,
      memberIsChild,
      memberIsParent,
    });
  }

  return groups.sort((a, b) => {
    if (a.memberIsChild !== b.memberIsChild) return a.memberIsChild ? -1 : 1;
    const aParents = a.parentMembers.map((parent) => parent.nickname).join(" ");
    const bParents = b.parentMembers.map((parent) => parent.nickname).join(" ");
    return aParents.localeCompare(bParents, "th") || a.parentSetKey.localeCompare(b.parentSetKey);
  });
}
