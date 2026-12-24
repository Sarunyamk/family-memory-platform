import type { Member, Prisma, Relationship } from "@/generated/prisma/client";
import type { RelationshipSubtype } from "@/domain/constants/relationships";
import { computeGenerationStates, type GenerationStateResult } from "@/domain/tree/generation";
import {
  buildParentSetKeysByChild,
  collectChildrenByParentSetKey,
} from "@/domain/tree/sibling-order";
import type { GraphRelationshipEdge } from "@/domain/tree/invariants";
import type { DbClient } from "@/server/families/family-access";

export type ActiveFamilyGraph = {
  members: Member[];
  membersById: Map<string, Member>;
  relationships: Relationship[];
  graphEdges: GraphRelationshipEdge[];
  overrides: Map<string, number>;
  generationStates: Map<string, GenerationStateResult>;
  parentKeysByChild: Map<string, string>;
  childrenByParentSetKey: Map<string, Set<string>>;
};

export async function loadActiveFamilyGraph(
  db: DbClient,
  familyId: string,
): Promise<ActiveFamilyGraph> {
  const [members, relationshipRows, generationRows] = await Promise.all([
    db.member.findMany({
      where: { familyId, deletedAt: null },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    db.relationship.findMany({
      where: { familyId, deletedAt: null },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    db.generationState.findMany({
      where: { member: { familyId, deletedAt: null }, overrideValue: { not: null } },
      select: { memberId: true, overrideValue: true },
    }),
  ]);

  const membersById = new Map(members.map((member) => [member.id, member]));
  const relationships = relationshipRows.filter(
    (row) => membersById.has(row.fromMemberId) && membersById.has(row.toMemberId),
  );

  const graphEdges: GraphRelationshipEdge[] = relationships.map((row) => ({
    id: row.id,
    kind: row.kind,
    fromMemberId: row.fromMemberId,
    toMemberId: row.toMemberId,
    subtype: row.subtype as RelationshipSubtype,
  }));

  const parentEdges = relationships
    .filter((row) => row.kind === "parent_child")
    .map((row) => ({ parentId: row.fromMemberId, childId: row.toMemberId }));
  const partnerEdges = relationships
    .filter((row) => row.kind === "partner")
    .map((row) => ({ memberAId: row.fromMemberId, memberBId: row.toMemberId }));

  const overrides = new Map<string, number>();
  for (const row of generationRows) {
    if (row.overrideValue !== null) overrides.set(row.memberId, row.overrideValue);
  }

  const generationStates = computeGenerationStates({
    memberIds: members.map((member) => member.id),
    parentEdges,
    partnerEdges,
    overrides,
  });
  const parentKeysByChild = buildParentSetKeysByChild(parentEdges);
  const childrenByParentSetKey = collectChildrenByParentSetKey(parentEdges);

  return {
    members,
    membersById,
    relationships,
    graphEdges,
    overrides,
    generationStates,
    parentKeysByChild,
    childrenByParentSetKey,
  };
}

export function generationForMember(
  graph: ActiveFamilyGraph,
  memberId: string,
): GenerationStateResult {
  return (
    graph.generationStates.get(memberId) ?? {
      effectiveGeneration: 1,
      computedGeneration: 1,
      hasOverride: false,
      conflict: false,
    }
  );
}

export function relationshipRowsToGenerationState(params: {
  memberIds: readonly string[];
  relationships: ReadonlyArray<
    Pick<Relationship, "kind" | "fromMemberId" | "toMemberId"> & { status?: string }
  >;
  overrides: ReadonlyMap<string, number>;
}): Map<string, GenerationStateResult> {
  const parentEdges = params.relationships
    .filter((row) => row.kind === "parent_child")
    .map((row) => ({ parentId: row.fromMemberId, childId: row.toMemberId }));
  const partnerEdges = params.relationships
    .filter((row) => row.kind === "partner")
    .map((row) => ({ memberAId: row.fromMemberId, memberBId: row.toMemberId }));
  return computeGenerationStates({
    memberIds: params.memberIds,
    parentEdges,
    partnerEdges,
    overrides: params.overrides,
  });
}

export type MemberTransactionClient = Prisma.TransactionClient;
