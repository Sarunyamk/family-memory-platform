import type { RelationshipKind, RelationshipSubtype } from "@/domain/constants/relationships";
import { computeGenerationStates } from "@/domain/tree/generation";
import { buildParentSetKey } from "@/domain/tree/sibling-order";
import type {
  TreeLayoutMember,
  TreeLayoutRelationship,
  TreeLayoutSiblingOrder,
} from "@/domain/tree/tree-layout";

export type SyntheticTreeMember = {
  id: string;
  createdAt: Date;
};

export type SyntheticTreeRelationship = {
  id: string;
  kind: RelationshipKind;
  fromMemberId: string;
  toMemberId: string;
  subtype: RelationshipSubtype;
  createdAt: Date;
};

export type SyntheticTreeSiblingGroup = {
  parentMemberIds: string[];
  orderedChildMemberIds: string[];
};

export type SyntheticTreeDataset = {
  memberCount: number;
  generationCount: number;
  members: SyntheticTreeMember[];
  relationships: SyntheticTreeRelationship[];
  siblingGroups: SyntheticTreeSiblingGroup[];
  rootMemberIds: string[];
};

const PARENT_SUBTYPES: readonly RelationshipSubtype[] = [
  "biological",
  "adoptive",
  "step",
  "foster",
  "unknown",
];
const PARTNER_SUBTYPES: readonly RelationshipSubtype[] = ["married", "partnered", "former"];

function defaultIdFactory(kind: "member" | "relationship", index: number): string {
  const prefix = kind === "member" ? "00000000" : "10000000";
  return `${prefix}-0000-4000-8000-${(index + 1).toString(16).padStart(12, "0")}`;
}

function allocateGenerationCounts(total: number, generationCount: number): number[] {
  if (generationCount < 2) throw new Error("generationCount must be at least 2");
  if (total < generationCount + 2) {
    throw new Error("memberCount is too small for the requested generationCount");
  }
  const remaining = total - 2;
  const weights = Array.from({ length: generationCount - 1 }, (_, index) => index + 1);
  const weightSum = weights.reduce((sum, value) => sum + value, 0);
  const counts = [2, ...weights.map((weight) => Math.floor((remaining * weight) / weightSum))];
  for (let index = 1; index < counts.length; index += 1) {
    if ((counts[index] ?? 0) < 1) counts[index] = 1;
  }
  let sum = counts.reduce((acc, value) => acc + value, 0);
  let index = counts.length - 1;
  while (sum < total) {
    counts[index] = (counts[index] ?? 0) + 1;
    sum += 1;
    index = index === 1 ? counts.length - 1 : index - 1;
  }
  while (sum > total) {
    const current = counts[index] ?? 0;
    if (current > 1) {
      counts[index] = current - 1;
      sum -= 1;
    }
    index = index === 1 ? counts.length - 1 : index - 1;
  }
  return counts;
}

/**
 * Deterministic synthetic Family graph used only for layout/API performance
 * fixtures (300/1,000 members across 10 generations). IDs/timestamps are
 * stable by default; callers inserting into a shared database can inject a
 * random id factory. Subtypes are mixed to exercise every edge style.
 */
export function buildSyntheticTreeDataset(params: {
  memberCount: number;
  generationCount?: number;
  createId?: (kind: "member" | "relationship", index: number) => string;
}): SyntheticTreeDataset {
  const generationCount = params.generationCount ?? 10;
  const createId = params.createId ?? defaultIdFactory;
  const generationCounts = allocateGenerationCounts(params.memberCount, generationCount);
  const baseTime = Date.UTC(2026, 0, 1, 0, 0, 0);

  const members: SyntheticTreeMember[] = [];
  const generations: SyntheticTreeMember[][] = [];
  let memberIndex = 0;
  for (const count of generationCounts) {
    const generationMembers: SyntheticTreeMember[] = [];
    for (let index = 0; index < count; index += 1) {
      const member: SyntheticTreeMember = {
        id: createId("member", memberIndex),
        createdAt: new Date(baseTime + memberIndex * 1000),
      };
      memberIndex += 1;
      members.push(member);
      generationMembers.push(member);
    }
    generations.push(generationMembers);
  }

  const relationships: SyntheticTreeRelationship[] = [];
  let relationshipIndex = 0;
  const addRelationship = (
    kind: RelationshipKind,
    fromMemberId: string,
    toMemberId: string,
    subtype: RelationshipSubtype,
  ): void => {
    relationships.push({
      id: createId("relationship", relationshipIndex),
      kind,
      fromMemberId,
      toMemberId,
      subtype,
      createdAt: new Date(baseTime + relationshipIndex * 500),
    });
    relationshipIndex += 1;
  };

  const pairsByGeneration: Array<Array<[SyntheticTreeMember, SyntheticTreeMember]>> = [];
  for (let generation = 0; generation < generations.length; generation += 1) {
    const generationMembers = generations[generation] ?? [];
    const pairs: Array<[SyntheticTreeMember, SyntheticTreeMember]> = [];
    for (let index = 0; index + 1 < generationMembers.length; index += 2) {
      const first = generationMembers[index];
      const second = generationMembers[index + 1];
      if (!first || !second) continue;
      pairs.push([first, second]);
      const [fromId, toId] = first.id < second.id ? [first.id, second.id] : [second.id, first.id];
      const subtype = PARTNER_SUBTYPES[generation % PARTNER_SUBTYPES.length] ?? "married";
      addRelationship("partner", fromId, toId, subtype);
    }
    pairsByGeneration.push(pairs);
  }

  const siblingGroups: SyntheticTreeSiblingGroup[] = [];
  for (let generation = 1; generation < generations.length; generation += 1) {
    const previousPairs = pairsByGeneration[generation - 1] ?? [];
    const parentGroups = new Map<string, SyntheticTreeSiblingGroup>();
    const generationMembers = generations[generation] ?? [];
    for (let index = 0; index < generationMembers.length; index += 1) {
      const child = generationMembers[index];
      const pair = previousPairs[index % previousPairs.length];
      if (!child || !pair) continue;
      const parentIds = [pair[0].id, pair[1].id];
      const subtype =
        PARENT_SUBTYPES[(index + generation) % PARENT_SUBTYPES.length] ?? "biological";
      for (const parentId of parentIds) {
        addRelationship("parent_child", parentId, child.id, subtype);
      }
      const parentSetKey = buildParentSetKey(parentIds);
      const group = parentGroups.get(parentSetKey);
      if (group) {
        group.orderedChildMemberIds.push(child.id);
      } else {
        const created: SyntheticTreeSiblingGroup = {
          parentMemberIds: parentIds,
          orderedChildMemberIds: [child.id],
        };
        parentGroups.set(parentSetKey, created);
        siblingGroups.push(created);
      }
    }
  }

  const rootMembers = generations[0] ?? [];
  return {
    memberCount: members.length,
    generationCount: generations.length,
    members,
    relationships,
    siblingGroups,
    rootMemberIds: rootMembers.map((member) => member.id),
  };
}

export function syntheticTreeLayoutInput(dataset: SyntheticTreeDataset): {
  members: TreeLayoutMember[];
  relationships: TreeLayoutRelationship[];
  siblingOrders: TreeLayoutSiblingOrder[];
  rootMemberIds: string[];
} {
  const generationStates = computeGenerationStates({
    memberIds: dataset.members.map((member) => member.id),
    parentEdges: dataset.relationships
      .filter((relationship) => relationship.kind === "parent_child")
      .map((relationship) => ({
        parentId: relationship.fromMemberId,
        childId: relationship.toMemberId,
      })),
    partnerEdges: dataset.relationships
      .filter((relationship) => relationship.kind === "partner")
      .map((relationship) => ({
        memberAId: relationship.fromMemberId,
        memberBId: relationship.toMemberId,
      })),
    overrides: new Map(),
  });
  return {
    members: dataset.members.map((member) => ({
      memberId: member.id,
      createdAt: member.createdAt,
      effectiveGeneration: generationStates.get(member.id)?.effectiveGeneration ?? 1,
    })),
    relationships: dataset.relationships.map((relationship) => ({
      relationshipId: relationship.id,
      kind: relationship.kind,
      fromMemberId: relationship.fromMemberId,
      toMemberId: relationship.toMemberId,
      subtype: relationship.subtype,
    })),
    siblingOrders: dataset.siblingGroups.map((group) => ({
      parentSetKey: buildParentSetKey(group.parentMemberIds),
      orderedChildMemberIds: group.orderedChildMemberIds,
    })),
    rootMemberIds: dataset.rootMemberIds,
  };
}
